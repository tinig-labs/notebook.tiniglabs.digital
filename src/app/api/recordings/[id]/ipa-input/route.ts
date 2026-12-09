import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { deviceUser } from "@/lib/devices";
import { audioBucket, rateLimit } from "@/lib/cf";
import { MAX_AUDIO_BYTES } from "@/lib/constants";
import { P256_PUB_B64 } from "@/lib/crypto/e2ee";
import { ipaInputKey } from "@/lib/transcribe";

type Ctx = { params: Promise<{ id: string }> };

/**
 * A clip sealed on the device to Modal's public key, waiting to be transcribed. Neither this
 * Worker nor R2 can open it. It is deleted once Modal answers (src/lib/transcribe.ts).
 */
export async function PUT(r: Request, c: Ctx) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  const { id } = await c.params;
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  if (!(await rateLimit("UPLOAD_LIMITER", user.id))) return Response.json({ error: "Slow down." }, { status: 429 });
  const ephPub = r.headers.get("x-eph-pub");
  if (!ephPub || !P256_PUB_B64.test(ephPub)) return Response.json({ error: "bad x-eph-pub" }, { status: 400 });

  const t = schema.records;
  const [row] = await db()
    .select({ id: t.id })
    .from(t)
    .where(and(eq(t.id, id), eq(t.userId, user.id), eq(t.kind, "recording"), eq(t.deleted, false)))
    .limit(1);
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });

  const len = Number(r.headers.get("content-length"));
  if (!len || len > MAX_AUDIO_BYTES + 64) return Response.json({ error: "Audio too large." }, { status: 413 });
  const buf = await r.arrayBuffer();
  if (buf.byteLength !== len) return Response.json({ error: "Incomplete upload." }, { status: 400 });
  await audioBucket().put(ipaInputKey(id), buf, {
    httpMetadata: { contentType: "application/octet-stream" },
    customMetadata: { userId: user.id, ephPub, enc: "ecdh-p256-hkdf-aes-256-gcm" },
  });
  return Response.json({ ok: true });
}
