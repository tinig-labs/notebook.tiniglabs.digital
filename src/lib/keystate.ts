import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const KEY_HEADER = "x-key-id";
export const KEY_ID = /^[0-9a-f]{32}$/;

export async function keyState(userId: string) {
  const [row] = await db().select().from(schema.userKeys).where(eq(schema.userKeys.userId, userId)).limit(1);
  return row ?? null;
}

export const keyChangedResponse = () =>
  Response.json({ error: "This device has an old notebook key. Add it again from another device.", code: "KEY_CHANGED" }, { status: 409 });

/**
 * Writes must be encrypted under the user's current notebook key: a device still holding an old
 * key (before migration, or after a rotation) is turned away until it is paired again, so it
 * can't upload data no other device can read. Accounts not yet on E2EE pass.
 */
export async function checkKey(r: Request, userId: string) {
  const row = await keyState(userId);
  if (!row?.keyId) return null;
  return r.headers.get(KEY_HEADER) === row.keyId ? null : keyChangedResponse();
}
