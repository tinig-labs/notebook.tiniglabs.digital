import { and, eq, lt, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEVICE_HEADER, deviceUser } from "@/lib/devices";
import { rateLimit } from "@/lib/cf";
import { P256_PUB_B64, newPairId } from "@/lib/crypto/e2ee";

/**
 * A new device starts pairing: it stores its public key and gets a pairing id. It shows the id and
 * its key's fingerprint as a QR code / typed code; an existing device uses that to check the key
 * before wrapping the notebook key for it (see src/lib/crypto/e2ee.ts).
 */
const PAIR_TTL_MS = 10 * 60_000;

export async function POST(r: Request) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  if (!(await rateLimit("REQUEST_LIMITER", `pair:${user.id}`))) return Response.json({ error: "Slow down." }, { status: 429 });
  const b = (await r.json().catch(() => null)) as { devicePub?: string } | null;
  // Raw uncompressed P-256 point: 65 bytes, 88 base64 characters.
  if (typeof b?.devicePub !== "string" || !P256_PUB_B64.test(b.devicePub)) return Response.json({ error: "bad devicePub" }, { status: 400 });

  const p = schema.pairings;
  const deviceId = r.headers.get(DEVICE_HEADER)!;
  // One open request per device, and nothing stale.
  await db().delete(p).where(or(lt(p.expiresAt, new Date()), and(eq(p.userId, user.id), eq(p.deviceId, deviceId))));
  const id = newPairId();
  await db().insert(p).values({ id, userId: user.id, deviceId, devicePub: b.devicePub, expiresAt: new Date(Date.now() + PAIR_TTL_MS) });
  return Response.json({ pairId: id, expiresAt: Date.now() + PAIR_TTL_MS });
}
