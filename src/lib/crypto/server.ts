import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fromB64, toB64 } from "./aead";

/**
 * Pre-E2EE keys only. Before end-to-end encryption each user had a data key wrapped (AES-KW)
 * under NOTEBOOK_KEK. It is handed to that user's device once, so the device can re-encrypt
 * everything under a new key that the server never sees; the server copy is then deleted
 * (POST /api/keys). New users never get a server-held key. Delete this file, the
 * NOTEBOOK_KEK secret and user_keys.wrapped_dek once no row has wrapped_dek set.
 */

function kekSecret(version: number) {
  const v = version === 1 ? process.env.NOTEBOOK_KEK : process.env[`NOTEBOOK_KEK_V${version}`];
  if (!v) throw new Error(`NOTEBOOK_KEK${version === 1 ? "" : `_V${version}`} is not set`);
  const raw = fromB64(v);
  if (raw.length !== 32) throw new Error("NOTEBOOK_KEK must be 32 bytes, base64");
  return raw;
}

/** The legacy key as base64, or null when the user has none or has already moved to E2EE. */
export async function legacyKeyFor(userId: string): Promise<string | null> {
  const [row] = await db().select().from(schema.userKeys).where(eq(schema.userKeys.userId, userId)).limit(1);
  if (!row || row.keyId || !row.wrappedDek || !row.kekVersion) return null;
  const kek = await crypto.subtle.importKey("raw", kekSecret(row.kekVersion), "AES-KW", false, ["unwrapKey"]);
  const dek = await crypto.subtle.unwrapKey("raw", fromB64(row.wrappedDek), kek, "AES-KW", "AES-GCM", true, ["encrypt", "decrypt"]);
  return toB64(new Uint8Array(await crypto.subtle.exportKey("raw", dek)));
}
