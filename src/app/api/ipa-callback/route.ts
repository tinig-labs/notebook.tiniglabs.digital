import { finishTranscription, RETRY_ON_DEVICE } from "@/lib/transcribe";
import { isModalCaller } from "@/lib/modal";

/**
 * Modal posts each finished transcription here (see modal/notebook_phonemes.py), sealed to a key
 * only the user's devices hold: `{ job_id, sealed }` or `{ job_id, error }`.
 */
export async function POST(r: Request) {
  if (!(await isModalCaller(r.headers.get("authorization")))) return new Response("Unauthorized", { status: 401 });
  const b = (await r.json().catch(() => null)) as { job_id?: string; sealed?: string; error?: string; ipa?: string } | null;
  const id = b?.job_id;
  if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) return Response.json({ error: "bad job_id" }, { status: 400 });
  if (typeof b.error === "string") {
    await finishTranscription(id, { error: b.error.slice(0, 200) });
  } else if (typeof b.sealed === "string" && b.sealed.length <= 200_000 && /^[A-Za-z0-9+/=]+$/.test(b.sealed)) {
    await finishTranscription(id, { sealed: b.sealed });
  } else if (typeof b.ipa === "string") {
    // An unsealed answer (a Modal build from before end-to-end encryption): never store it.
    await finishTranscription(id, { error: RETRY_ON_DEVICE });
  } else {
    return Response.json({ error: "bad result" }, { status: 400 });
  }
  return Response.json({ ok: true });
}
