import { deviceUser } from "@/lib/devices";
import { audit } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/cf";
import { keyState } from "@/lib/keystate";

/**
 * The notebook key wrapped under the user's recovery key, for a device with no other device to
 * pair with. Useless without the recovery key, which only the user has; still rate limited.
 */
export async function GET(r: Request) {
  const g = await deviceUser(r);
  if (g.error) return g.error;
  const { user } = g;
  if (!(await rateLimit("OTP_LIMITER", `recovery:${user.id}`))) return Response.json({ error: "Slow down." }, { status: 429 });
  const row = await keyState(user.id);
  if (!row?.keyId || !row.recoveryWrapped) return Response.json({ error: "No recovery key is set up." }, { status: 404 });
  await audit(user.id, "key_recover", { ip: clientIp(r) });
  return Response.json({ keyId: row.keyId, recoveryWrapped: row.recoveryWrapped });
}
