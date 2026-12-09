import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEVICE_HEADER, deviceUser } from "@/lib/devices";
import { checkKey } from "@/lib/keystate";
import { P256_PUB_B64, PAIR_ID } from "@/lib/crypto/e2ee";

type Ctx = { params: Promise<{ id: string }> };

/** The existing device's side: read the new device's public key, then answer with the wrapped key. */
async function pending(userId: string, id: string) {
  if (!PAIR_ID.test(id)) return null;
  const p = schema.pairings;
  const [row] = await db()
    .select()
    .from(p)
    .where(and(eq(p.id, id), eq(p.userId, userId), gt(p.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

export async function GET(r: Request, c: Ctx) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const bad = await checkKey(r, g.user.id);
  if (bad) return bad;
  const row = await pending(g.user.id, (await c.params).id);
  if (!row || row.wrapped) return Response.json({ error: "This request has expired. Start again on the new device." }, { status: 404 });
  if (row.deviceId === r.headers.get(DEVICE_HEADER)) return Response.json({ error: "Open this on a device that already has your notebook." }, { status: 400 });
  const [dev] = await db().select({ name: schema.devices.name }).from(schema.devices).where(eq(schema.devices.id, row.deviceId)).limit(1);
  return Response.json({ devicePub: row.devicePub, deviceName: dev?.name ?? "New device" });
}

export async function POST(r: Request, c: Ctx) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const bad = await checkKey(r, g.user.id);
  if (bad) return bad;
  const { id } = await c.params;
  const row = await pending(g.user.id, id);
  const me = r.headers.get(DEVICE_HEADER)!;
  if (!row || row.deviceId === me) return Response.json({ error: "This request has expired. Start again on the new device." }, { status: 404 });
  const b = (await r.json().catch(() => null)) as { ephPub?: string; wrapped?: string } | null;
  if (typeof b?.ephPub !== "string" || !P256_PUB_B64.test(b.ephPub)) return Response.json({ error: "bad ephPub" }, { status: 400 });
  if (typeof b.wrapped !== "string" || !/^[A-Za-z0-9+/=]{40,200}$/.test(b.wrapped)) return Response.json({ error: "bad wrapped" }, { status: 400 });
  const p = schema.pairings;
  const [done] = await db()
    .update(p)
    .set({ ephPub: b.ephPub, wrapped: b.wrapped, approvedBy: me })
    .where(and(eq(p.id, id), isNull(p.wrapped)))
    .returning({ id: p.id });
  if (!done) return Response.json({ error: "Already answered." }, { status: 409 });
  return Response.json({ ok: true });
}
