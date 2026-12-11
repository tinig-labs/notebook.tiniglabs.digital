import { sql } from "drizzle-orm";
import { bigserial, boolean, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * The server is an encrypted store. Patient names, notes, labels and transcriptions live in
 * `records.data` as AES-256-GCM ciphertext under a key only the user's devices hold (end-to-end);
 * only structural fields needed for sync are plaintext.
 * Users themselves live in Neon Auth's `neon_auth` schema.
 */

export const recordKind = pgEnum("record_kind", ["patient", "recording", "label", "transcript", "target"]);
export const ipaStatus = pgEnum("ipa_status", ["none", "queued", "done", "failed"]);
export const requestStatus = pgEnum("request_status", ["pending", "approved", "denied"]);

/** Emails blocked from signing in. Anyone else can sign up; ADMIN_EMAILS can't be blocked. */
export const blocklist = pgTable("blocklist", {
  email: text("email").primaryKey(), // lowercase
  blockedAt: timestamp("blocked_at", { withTimezone: true }).notNull().defaultNow(),
  blockedBy: text("blocked_by").notNull(),
});

/** Legacy: closed-beta approvals, unused since the beta opened. Kept for the record. */
export const allowlist = pgTable("allowlist", {
  email: text("email").primaryKey(), // lowercase
  approvedAt: timestamp("approved_at", { withTimezone: true }).notNull().defaultNow(),
  approvedBy: text("approved_by").notNull(),
});

/** Legacy: closed-beta access requests, unused since the beta opened. Kept for the record. */
export const accessRequests = pgTable(
  "access_requests",
  {
    email: text("email").primaryKey(), // lowercase
    name: text("name").notNull(),
    clinic: text("clinic"),
    prcLicense: text("prc_license"),
    status: requestStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("access_requests_status_idx").on(t.status, t.createdAt)],
);

/**
 * Per-user key state. End-to-end: the notebook key lives only on the user's devices. The server
 * keeps its public fingerprint (`keyId`) and a copy wrapped under the user's recovery key, which
 * it can't open. `wrappedDek` is the pre-E2EE server-held key (AES-KW under NOTEBOOK_KEK), kept
 * only until that user's devices have re-encrypted everything, then set to null.
 */
export const userKeys = pgTable("user_keys", {
  userId: text("user_id").primaryKey(),
  wrappedDek: text("wrapped_dek"), // base64; legacy, null once migrated
  kekVersion: integer("kek_version"),
  keyId: text("key_id"), // hex fingerprint of the notebook key; null until E2EE is set up
  recoveryWrapped: text("recovery_wrapped"), // base64(iv || AES-GCM(raw key)) under the recovery key
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A new device asking an existing one for the notebook key. Public keys and the wrapped key only;
 * the code the user carries between the screens (pairing id + fingerprint) lets the existing
 * device check that the public key here is really the new device's. Rows live 10 minutes.
 */
export const pairings = pgTable(
  "pairings",
  {
    id: text("id").primaryKey(), // 8 base32 chars
    userId: text("user_id").notNull(),
    deviceId: text("device_id").notNull(), // the new device
    devicePub: text("device_pub").notNull(), // base64 raw P-256 public key
    ephPub: text("eph_pub"),
    wrapped: text("wrapped"),
    approvedBy: text("approved_by"), // device id
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("pairings_user_idx").on(t.userId)],
);

export const records = pgTable(
  "records",
  {
    id: text("id").primaryKey(), // client-generated UUID (transcripts: "t_" + recording id)
    userId: text("user_id").notNull(),
    kind: recordKind("kind").notNull(),
    parentId: text("parent_id"),
    // Monotonic change counter for pull-based sync. Bumped with nextval() on every write.
    rev: bigserial("rev", { mode: "number" }).notNull(),
    clientUpdatedAt: timestamp("client_updated_at", { withTimezone: true, mode: "date" }).notNull(),
    deleted: boolean("deleted").notNull().default(false),
    data: text("data").notNull().default(""), // base64(iv || AES-GCM ciphertext), AAD = id
    // Recordings only
    audioBytes: integer("audio_bytes"),
    audioUploaded: boolean("audio_uploaded").notNull().default(false),
    ipaStatus: ipaStatus("ipa_status").notNull().default("none"),
    ipaAttempts: integer("ipa_attempts").notNull().default(0),
    ipaError: text("ipa_error"),
    // Set while a Worker is transcribing, so the cron and a user's request don't run it twice.
    ipaClaimedAt: timestamp("ipa_claimed_at", { withTimezone: true }),
    // Modal's answer, sealed to a key only the user's devices hold. Cleared when a device has
    // turned it into a transcript record.
    ipaResult: text("ipa_result"),
  },
  (t) => [
    index("records_user_rev_idx").on(t.userId, t.rev),
    index("records_ipa_queue_idx").on(t.ipaStatus).where(sql`${t.ipaStatus} = 'queued'`),
  ],
);

export const devices = pgTable(
  "devices",
  {
    id: text("id").primaryKey(), // random per install, stored in IndexedDB
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    // Neon Auth session last seen on this device, so revoking the device also ends the session.
    sessionId: text("session_id"),
  },
  (t) => [uniqueIndex("devices_user_id_idx").on(t.userId, t.id), index("devices_user_session_idx").on(t.userId, t.sessionId)],
);

export const auditActions = [
  "sign_in_device",
  "export",
  "transcribe",
  "device_revoke",
  "account_delete",
  "access_approve",
  "access_deny",
  "access_revoke",
  "access_block",
  "access_unblock",
  "key_setup",
  "key_recover",
  "device_pair",
] as const;
export type AuditAction = (typeof auditActions)[number];

/** Who did what, never with patient content. Kept for the security record (NPC Circular 2016-01). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: text("user_id").notNull(),
    action: text("action").$type<AuditAction>().notNull(),
    recordId: text("record_id"),
    detail: text("detail"),
    ip: text("ip"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_user_at_idx").on(t.userId, t.at)],
);

export type RecordRow = typeof records.$inferSelect;
