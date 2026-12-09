import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { legacyKeyFor } from "@/lib/crypto/server";
import { deviceUser } from "@/lib/devices";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/cf";
import { KEY_ID, keyState } from "@/lib/keystate";

/**
 * The server never holds the notebook key. It answers with the key's public fingerprint, so a
 * device can tell whether the key it has is current. Accounts from before end-to-end encryption
 * also get their old server-held key, once per device, so a device can re-encrypt everything
 * under a new key; POST then deletes the server copy for good.
 */
export async function GET(r: Request) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  if (g.device === "new") await audit(user.id, "sign_in_device", { ip: clientIp(r) });

  const row = await keyState(user.id);
  const legacyKey = row?.keyId ? null : await legacyKeyFor(user.id);
  return Response.json({
    user: { id: user.id, email: user.email, name: user.name, admin: user.admin },
    keyId: row?.keyId ?? null,
    ...(legacyKey ? { legacyKey } : {}),
  });
}

/**
 * Sets the notebook key's fingerprint and the recovery-wrapped copy: on the first device, when
 * an account moves to E2EE (the legacy key is deleted here), or with a new recovery key
 * (`previousKeyId` must name the current key, so two devices can't overwrite each other).
 */
export async function POST(r: Request) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  const b = (await r.json().catch(() => null)) as { keyId?: string; recoveryWrapped?: string; previousKeyId?: string | null } | null;
  if (!b || typeof b.keyId !== "string" || !KEY_ID.test(b.keyId)) return Response.json({ error: "bad keyId" }, { status: 400 });
  if (typeof b.recoveryWrapped !== "string" || !/^[A-Za-z0-9+/=]{40,200}$/.test(b.recoveryWrapped)) return Response.json({ error: "bad recoveryWrapped" }, { status: 400 });

  const t = schema.userKeys;
  const prev = b.previousKeyId ?? null;
  const set = { keyId: b.keyId, recoveryWrapped: b.recoveryWrapped, wrappedDek: null, kekVersion: null, updatedAt: new Date() };
  const [row] = await db()
    .insert(t)
    .values({ userId: user.id, ...set })
    .onConflictDoUpdate({
      target: t.userId,
      set,
      // First E2EE key for a legacy account, or a change by a device that holds the current key.
      setWhere: prev ? sql`${t.keyId} = ${prev}` : sql`${t.keyId} is null`,
    })
    .returning({ keyId: t.keyId });
  if (!row) {
    const [cur] = await db().select({ keyId: t.keyId }).from(t).where(eq(t.userId, user.id)).limit(1);
    // A retry of the same request is fine.
    if (cur?.keyId === b.keyId) return Response.json({ ok: true, keyId: b.keyId });
    return Response.json({ error: "The notebook key was changed on another device.", code: "KEY_CHANGED" }, { status: 409 });
  }
  await audit(user.id, "key_setup", { detail: prev ? (prev === b.keyId ? "new recovery key" : "rotate") : "setup", ip: clientIp(r) });
  return Response.json({ ok: true, keyId: b.keyId });
}
