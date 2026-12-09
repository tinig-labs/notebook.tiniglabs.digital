import "server-only";

export type IpaSegment = { start: number; end: number; ipa: string };
export type IpaResult = { model: string; ipa: string; segments: IpaSegment[] };

/**
 * Hands one sealed clip to modal/notebook_phonemes.py. The CPU front door answers in about a
 * second; the GPU job runs in the background and posts its sealed result to /api/ipa-callback.
 * This keeps the Worker well inside Cloudflare's 30 s limit for background work, even on a cold
 * GPU start. The Worker can't read the clip: it was sealed on the device to Modal's public key
 * (src/lib/crypto/e2ee.ts), and `ephPub` is the device's ephemeral half of that exchange.
 */
export async function submitJob(jobId: string, sealed: Uint8Array, ephPub: string) {
  const url = process.env.MODAL_ENDPOINT_URL;
  const token = process.env.MODAL_TOKEN;
  if (!url || !token) throw new Error("MODAL_ENDPOINT_URL / MODAL_TOKEN not set");
  const res = await fetch(`${url.replace(/\/$/, "")}/jobs`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/octet-stream", "x-job-id": jobId, "x-eph-pub": ephPub },
    body: sealed as Uint8Array<ArrayBuffer>,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Modal ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Constant-time check of the bearer token Modal sends with results. */
export async function isModalCaller(authorization: string | null) {
  const token = process.env.MODAL_TOKEN;
  if (!token || !authorization) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(authorization)),
    crypto.subtle.digest("SHA-256", enc.encode(`Bearer ${token}`)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
