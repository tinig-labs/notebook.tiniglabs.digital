"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, MonitorSmartphone } from "lucide-react";
import { Button, ButtonLink, Card, Field, Input } from "@/components/ui";
import { FormError } from "@/components/auth/auth-shell";
import { fromB64 } from "@/lib/crypto/aead";
import { parsePairCode, wrapForDevice } from "@/lib/crypto/e2ee";
import { loadKey } from "@/lib/local/keys";
import { api } from "@/lib/local/sync";

/**
 * Approve a new device: reached by scanning its QR code (the code is in the URL fragment, which
 * never reaches the server) or by typing the code. The code includes a fingerprint of the new
 * device's public key, so the server can't slip in a key of its own.
 */
export default function PairPage() {
  const [code, setCode] = useState("");
  const [req, setReq] = useState<{ pairId: string; fingerprint: string; devicePub: string; deviceName: string } | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function look(input: string) {
    setError(null);
    setBusy(true);
    try {
      const { pairId, fingerprint } = parsePairCode(input);
      const res = await api(`/api/pair/${pairId}`).catch(async (e) => {
        throw new Error(e instanceof Error && /404/.test(e.message) ? "That request has expired or was already used. Start again on the new device." : "Couldn't reach the server.");
      });
      const j = (await res.json()) as { devicePub: string; deviceName: string };
      setReq({ pairId, fingerprint, ...j });
      history.replaceState(null, "", location.pathname); // the code is single-use; don't keep it in history
    } catch (e) {
      setCode(input);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    // Opened from the new device's QR code.
    const h = location.hash.slice(1);
    if (h) void Promise.resolve(h).then(look);
  }, []);

  async function approve() {
    if (!req) return;
    setBusy(true);
    setError(null);
    try {
      const key = await loadKey();
      if (!key) throw new Error("This device doesn't have the notebook key.");
      const body = await wrapForDevice(key, req.pairId, fromB64(req.devicePub), req.fingerprint);
      await api(`/api/pair/${req.pairId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="mb-2 text-[clamp(2rem,8vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em]">Add a device</h1>
      <Card className="space-y-4">
        {done ? (
          <p className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <span>Done. The new device opens your notebook in a moment.</span>
          </p>
        ) : req ? (
          <>
            <p className="flex items-start gap-3">
              <MonitorSmartphone className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                Give <span className="font-semibold">{req.deviceName}</span> access to your notebook? Only approve a device you&apos;re holding or
                just signed in on yourself.
              </span>
            </p>
            <FormError message={error} />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void approve()} disabled={busy}>
                {busy ? "Approving…" : "Approve"}
              </Button>
              <ButtonLink href="/app/settings" variant="ghost">
                Cancel
              </ButtonLink>
            </div>
          </>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void look(code);
            }}
          >
            <p className="text-sm text-muted">
              Sign in on the new device. It shows a QR code: scan it with this device&apos;s camera, or type the code it shows here.
            </p>
            <Field label="Code from the new device">
              <Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" spellCheck={false} className="font-mono" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" />
            </Field>
            <FormError message={error} />
            <Button disabled={busy || !code.trim()}>{busy ? "Checking…" : "Continue"}</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
