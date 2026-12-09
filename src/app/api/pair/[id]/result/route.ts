import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEVICE_HEADER, deviceUser } from "@/lib/devices";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/cf";
import { keyState } from "@/lib/keystate";
import { PAIR_ID } from "@/lib/crypto/e2ee";

type Ctx = { params: Promise<{ id: string }> };

/** The new device polls here. The answer is handed out once, then the row is deleted. */
export async function GET(r: Request, c: Ctx) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { id } = await c.params;
  if (!PAIR_ID.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const p = schema.pairings;
  const mine = and(eq(p.id, id), eq(p.userId, g.user.id), eq(p.deviceId, r.headers.get(DEVICE_HEADER)!));
  const [row] = await db()
    .select()
    .from(p)
    .where(and(mine, gt(p.expiresAt, new Date())))
    .limit(1);
  if (!row) return Response.json({ error: "This request has expired. Start again." }, { status: 404 });
  if (!row.wrapped || !row.ephPub) return Response.json({ status: "waiting" });
  await db().delete(p).where(mine);
  const ks = await keyState(g.user.id);
  await audit(g.user.id, "device_pair", { detail: row.approvedBy ? `approved by ${row.approvedBy.slice(0, 8)}` : undefined, ip: clientIp(r) });
  return Response.json({ status: "approved", ephPub: row.ephPub, wrapped: row.wrapped, keyId: ks?.keyId ?? null });
}
