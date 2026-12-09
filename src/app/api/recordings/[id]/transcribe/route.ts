import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { deviceUser } from "@/lib/devices";
import { audioBucket, later, queueBucket, rateLimit } from "@/lib/cf";
import { markQueued } from "@/lib/ipa-queue";
import { CLAIM_STALE, ipaInputKey, startTranscription } from "@/lib/transcribe";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Queues IPA for one recording and hands it to Modal right away; the cron retries anything unanswered.
 * The device first uploads the clip sealed to Modal (./ipa-input), so the server never sees it.
 * Each call can cost a GPU job, so it is rate limited, and a job already with Modal is never re-sent.
 */
export async function POST(r: Request, c: Ctx) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  const { id } = await c.params;
  if (!(await rateLimit("TRANSCRIBE_LIMITER", user.id))) return Response.json({ error: "Slow down." }, { status: 429 });

  const t = schema.records;
  const mine = and(eq(t.id, id), eq(t.userId, user.id), eq(t.kind, "recording"), eq(t.deleted, false));
  const inFlight = sql`(${t.ipaStatus} = 'queued' and ${t.ipaClaimedAt} is not null and ${t.ipaClaimedAt} >= now() - ${CLAIM_STALE})`;

  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id) || !(await audioBucket().head(ipaInputKey(id)))) return Response.json({ error: "Upload the sealed clip first." }, { status: 409 });

  const [row] = await db()
    .update(t)
    .set({ ipaStatus: "queued", ipaAttempts: 0, ipaError: null, ipaClaimedAt: null, ipaResult: null, rev: sql`nextval(pg_get_serial_sequence('records', 'rev'))` })
    .where(and(mine, sql`not ${inFlight}`))
    .returning({ id: t.id });
  if (!row) {
    // Already being transcribed: report it as queued without starting another job.
    const [busy] = await db().select({ id: t.id }).from(t).where(and(mine, inFlight)).limit(1);
    if (busy) return Response.json({ ok: true, status: "queued" }, { status: 202 });
    return Response.json({ error: "Recording not found." }, { status: 404 });
  }
  // After the commit above, so the cron can't miss it (src/lib/ipa-queue.ts).
  await markQueued(queueBucket());
  later(startTranscription(id, user.id));
  return Response.json({ ok: true, status: "queued" }, { status: 202 });
}
