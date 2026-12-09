import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { audioBucket, queueBucket } from "@/lib/cf";
import { markQueued } from "@/lib/ipa-queue";
import { submitJob } from "@/lib/modal";
import { IPA_MAX_ATTEMPTS } from "@/lib/constants";
import { audit } from "@/lib/audit";

/**
 * Transcription without the server ever seeing audio or IPA:
 *   1. the device seals the clip to Modal's public key and PUTs it to /api/recordings/[id]/ipa-input
 *      (stored in R2 under ipaInputKey(id));
 *   2. startTranscription forwards those bytes to Modal unchanged;
 *   3. Modal opens them in memory, transcribes, and seals the result to a key only the user's
 *      devices hold; finishTranscription stores that as records.ipa_result;
 *   4. a device opens it and saves the transcript record (src/lib/local/sync.ts).
 */

export const transcriptId = (recordingId: string) => `t_${recordingId}`;
export const ipaInputKey = (recordingId: string) => `ipa-req/${recordingId}`;
/** A job not answered within this long is retried by the cron (GPU timeout is 10 min). */
export const CLAIM_STALE = sql`interval '12 minutes'`;
export const RETRY_ON_DEVICE = "Request transcription again on your device.";

const nextRev = sql`nextval(pg_get_serial_sequence('records', 'rev'))`;
const t = schema.records;

async function fail(id: string, attempts: number, msg: string, retryable = true) {
  console.error("transcription failed", id, msg);
  const retry = retryable && attempts < IPA_MAX_ATTEMPTS;
  await db()
    .update(t)
    .set({ ipaStatus: retry ? "queued" : "failed", ipaError: msg.slice(0, 300), ipaClaimedAt: null, rev: nextRev })
    .where(eq(t.id, id));
  if (retry) await markQueued(queueBucket());
  else await audioBucket().delete(ipaInputKey(id)).catch(() => {});
}

/** Step 2: hand the sealed clip to Modal. Returns in a few seconds; the answer comes to /api/ipa-callback. */
export async function startTranscription(id: string, userId: string) {
  const [row] = await db()
    .update(t)
    .set({ ipaAttempts: sql`${t.ipaAttempts} + 1`, ipaClaimedAt: new Date() })
    .where(
      and(
        eq(t.id, id),
        eq(t.userId, userId),
        eq(t.ipaStatus, "queued"),
        eq(t.deleted, false),
        sql`(${t.ipaClaimedAt} is null or ${t.ipaClaimedAt} < now() - ${CLAIM_STALE})`,
      ),
    )
    .returning({ attempts: t.ipaAttempts });
  if (!row) return false;
  try {
    const obj = await audioBucket().get(ipaInputKey(id));
    // Queued before end-to-end encryption, when the server could still open the audio itself.
    if (!obj) {
      await fail(id, row.attempts, RETRY_ON_DEVICE, false);
      return false;
    }
    const ephPub = obj.customMetadata?.ephPub;
    if (!ephPub || obj.customMetadata?.userId !== userId) throw new Error("sealed input has no key");
    await submitJob(id, new Uint8Array(await obj.arrayBuffer()), ephPub);
    return true;
  } catch (e) {
    await fail(id, row.attempts, e instanceof Error ? e.message : String(e));
    return false;
  }
}

/** Step 3: Modal's answer, still sealed. Reaches the user's devices through sync. */
export async function finishTranscription(id: string, result: { sealed: string } | { error: string }) {
  const [row] = await db()
    .select({ userId: t.userId, attempts: t.ipaAttempts })
    .from(t)
    .where(and(eq(t.id, id), eq(t.kind, "recording"), eq(t.deleted, false), eq(t.ipaStatus, "queued")))
    .limit(1);
  if (!row) return false; // deleted, or already answered
  if ("error" in result) {
    await fail(id, row.attempts, `model: ${result.error}`);
    return true;
  }
  await db().update(t).set({ ipaStatus: "done", ipaError: null, ipaClaimedAt: null, ipaResult: result.sealed, rev: nextRev }).where(eq(t.id, id));
  await audioBucket().delete(ipaInputKey(id)).catch(() => {});
  await audit(row.userId, "transcribe", { recordId: id });
  return true;
}
