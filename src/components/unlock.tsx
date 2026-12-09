"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download, KeyRound, LoaderCircle, ShieldCheck, Smartphone } from "lucide-react";
import { Button, Field, Textarea } from "./ui";
import { AuthShell, FormError } from "./auth/auth-shell";
import { toB64 } from "@/lib/crypto/aead";
import {
  exportPublic,
  formatRecoveryKey,
  generateEcdhKeyPair,
  generateNotebookKey,
  keyId as fingerprintOf,
  newRecoveryKey,
  pairCode,
  pairFingerprint,
  parseRecoveryKey,
  unwrapFromDevice,
  unwrapWithRecovery,
  wrapForRecovery,
} from "@/lib/crypto/e2ee";
import { fromB64 } from "@/lib/crypto/aead";
import { deviceId, loadPairing, savePairing, storeNotebookKey, clearPairing, type Me } from "@/lib/local/keys";
import { reopen } from "@/lib/local/boot";
import { CONTACT_EMAIL } from "@/lib/constants";

/** Plain fetch for the screens shown before the notebook is open (no sync engine yet). */
async function call(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("x-device-id", await deviceId());
  if (init.body) headers.set("content-type", "application/json");
  return fetch(path, { ...init, headers, credentials: "same-origin", cache: "no-store" });
}

async function errorOf(res: Response) {
  const j = (await res.json().catch(() => null)) as { error?: string } | null;
  return j?.error ?? `Something went wrong (HTTP ${res.status}).`;
}

// ---- Recovery key --------------------------------------------------------------------------------

/** Shows a recovery key once, with ways to keep it. `onSaved` fires when the box is ticked. */
export function RecoveryKeyPanel({ recovery, email, onSaved }: { recovery: Uint8Array; email: string; onSaved: (ok: boolean) => void }) {
  const text = formatRecoveryKey(recovery);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  function download() {
    const body = [
      "tinig labs notebook: recovery key",
      "",
      `Account: ${email}`,
      `Recovery key: ${text}`,
      "",
      "This key opens your notebook if you lose all your signed-in devices.",
      "We don't have a copy and can't reset it. Keep it somewhere safe and private,",
      "for example printed and filed, or in a password manager.",
      "",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "tinig-notebook-recovery-key.txt" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-4">
      <p className="rounded-panel bg-surface px-4 py-4 text-center font-mono text-lg leading-relaxed tracking-wide break-words select-all" aria-label="Recovery key">
        {text}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" type="button" onClick={download}>
          <Download size={16} aria-hidden="true" /> Download
        </Button>
        <Button
          variant="secondary"
          type="button"
          onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true))}
        >
          <Copy size={16} aria-hidden="true" /> {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5 accent-[var(--color-accent)]"
          checked={saved}
          onChange={(e) => {
            setSaved(e.target.checked);
            onSaved(e.target.checked);
          }}
        />
        <span>I&apos;ve saved my recovery key somewhere safe. Without it or another signed-in device, my notebook can&apos;t be opened.</span>
      </label>
    </div>
  );
}

// ---- First device / moving to end-to-end encryption -------------------------------------------

export function SetupScreen({ me, migrating }: { me: Me; migrating: boolean }) {
  const [keys, setKeys] = useState<{ key: CryptoKey; recovery: Uint8Array } | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void generateNotebookKey().then((key) => setKeys({ key, recovery: newRecoveryKey() }));
  }, []);

  async function finish() {
    if (!keys) return;
    setBusy(true);
    setError(null);
    try {
      const id = await fingerprintOf(keys.key);
      const recoveryWrapped = await wrapForRecovery(keys.key, keys.recovery, me.id);
      const res = await call("/api/keys", { method: "POST", body: JSON.stringify({ keyId: id, recoveryWrapped, previousKeyId: null }) });
      if (res.status === 409) return reopen(); // set up on another device meanwhile: pair with it instead
      if (!res.ok) throw new Error(await errorOf(res));
      await storeNotebookKey(keys.key, id);
      reopen();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title={migrating ? "Your notebook now locks with your own key" : "Set up your notebook"}
      footer={
        <>
          The notebook key stays on your devices. We store your patients and recordings encrypted, and can&apos;t open them.{" "}
          <a href="/privacy" className="font-semibold text-accent">
            How it works
          </a>
        </>
      }
    >
      <p className="text-sm text-muted">
        {migrating
          ? "Until now our servers held the key to your notebook. From today only your devices do. This device will re-encrypt everything in the background, and our copy of the old key is deleted."
          : "Your notebook is encrypted with a key that only your devices have."}{" "}
        To add a device later, approve it from one that&apos;s already signed in. If you ever lose all of them, this recovery key is the only way back in.
      </p>
      {keys ? (
        <RecoveryKeyPanel recovery={keys.recovery} email={me.email} onSaved={setSaved} />
      ) : (
        <LoaderCircle className="mx-auto animate-spin text-muted motion-reduce:animate-none" aria-label="Making your key" />
      )}
      <FormError message={error} />
      <Button className="w-full" disabled={!keys || !saved || busy} onClick={() => void finish()}>
        <ShieldCheck size={16} aria-hidden="true" /> {busy ? "Saving…" : "Open my notebook"}
      </Button>
    </AuthShell>
  );
}

// ---- A new device -------------------------------------------------------------------------------

type Waiting = { pairId: string; code: string; link: string; qr: string; priv: CryptoKey; expiresAt: number };

export function PairScreen({ me, keyId }: { me: Me; keyId: string }) {
  const [mode, setMode] = useState<"pair" | "recover">("pair");
  const [w, setW] = useState<Waiting | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restart, setRestart] = useState(0);
  const finishing = useRef(false);

  // Start (or resume) a pairing request.
  useEffect(() => {
    if (mode !== "pair") return;
    let live = true;
    (async () => {
      let p = await loadPairing();
      if (!p || p.expiresAt < Date.now() + 30_000) {
        const pair = await generateEcdhKeyPair();
        const pub = toB64(await exportPublic(pair.publicKey));
        const res = await call("/api/pair", { method: "POST", body: JSON.stringify({ devicePub: pub }) });
        if (!res.ok) throw new Error(await errorOf(res));
        const j = (await res.json()) as { pairId: string; expiresAt: number };
        p = { pairId: j.pairId, priv: pair.privateKey, pub, expiresAt: j.expiresAt };
        await savePairing(p);
      }
      const code = pairCode(p.pairId, await pairFingerprint(fromB64(p.pub)));
      const link = `${location.origin}/app/pair#${code}`;
      const svg = await QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
      if (live) setW({ pairId: p.pairId, code, link, qr: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, priv: p.priv, expiresAt: p.expiresAt });
    })().catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [mode, restart]);

  // Wait for an existing device to answer.
  useEffect(() => {
    if (mode !== "pair" || !w) return;
    let live = true;
    const tick = async () => {
      if (!live || finishing.current) return;
      if (Date.now() > w.expiresAt) {
        await clearPairing();
        setW(null);
        setRestart((n) => n + 1);
        return;
      }
      try {
        const res = await call(`/api/pair/${w.pairId}/result`);
        if (res.status === 404) {
          await clearPairing();
          setW(null);
          setRestart((n) => n + 1);
          return;
        }
        const j = (await res.json()) as { status: string; ephPub?: string; wrapped?: string; keyId?: string };
        if (j.status === "approved" && j.ephPub && j.wrapped) {
          finishing.current = true;
          const key = await unwrapFromDevice(w.priv, w.pairId, j.ephPub, j.wrapped);
          const id = await fingerprintOf(key);
          if (id !== (j.keyId ?? keyId)) throw new Error("The key from the other device doesn't match this account. Try again.");
          await storeNotebookKey(key, id);
          reopen();
          return;
        }
      } catch (e) {
        finishing.current = false;
        setError(e instanceof Error ? e.message : String(e));
      }
      if (live) timer = setTimeout(() => void tick(), 2500);
    };
    let timer = setTimeout(() => void tick(), 1500);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [mode, w, keyId]);

  if (mode === "recover") return <RecoverScreen me={me} keyId={keyId} onBack={() => setMode("pair")} />;

  return (
    <AuthShell
      title="Add this device"
      footer={
        <button type="button" className="font-semibold text-accent" onClick={() => setMode("recover")}>
          No other device? Use your recovery key
        </button>
      }
    >
      <p className="text-sm text-muted">
        Your notebook is end-to-end encrypted, so its key has to come from a device that already has it. On that device, scan this code with the
        camera, or open <span className="font-semibold text-text">Settings → Add a device</span> and type the code below.
      </p>
      {w ? (
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={w.qr} alt="QR code to approve this device" className="mx-auto size-56 rounded-panel bg-white p-2 ring-1 ring-border" />
          <p className="text-center font-mono text-lg tracking-wide" aria-label="Pairing code">
            {w.code}
          </p>
          <p className="flex items-center justify-center gap-2 text-sm text-muted" role="status">
            <Smartphone size={16} aria-hidden="true" /> Waiting for your other device…
          </p>
        </div>
      ) : (
        !error && <LoaderCircle className="mx-auto animate-spin text-muted motion-reduce:animate-none" aria-label="Preparing" />
      )}
      <FormError message={error} />
      <p className="text-xs text-muted">Signed in as {me.email}.</p>
    </AuthShell>
  );
}

function RecoverScreen({ me, keyId, onBack }: { me: Me; keyId: string; onBack: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let recovery: Uint8Array;
      try {
        recovery = parseRecoveryKey(text);
      } catch {
        throw new Error("That doesn't look like a recovery key. It has 52 letters and numbers.");
      }
      const res = await call("/api/keys/recovery");
      if (!res.ok) throw new Error(await errorOf(res));
      const j = (await res.json()) as { keyId: string; recoveryWrapped: string };
      let key: CryptoKey;
      try {
        key = await unwrapWithRecovery(j.recoveryWrapped, recovery, me.id);
      } catch {
        throw new Error("That recovery key doesn't open this notebook. Check it and try again.");
      }
      const id = await fingerprintOf(key);
      if (id !== j.keyId || id !== keyId) throw new Error("This recovery key is for an older key. Use your newest one.");
      await storeNotebookKey(key, id);
      reopen();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Use your recovery key"
      footer={
        <>
          <button type="button" className="font-semibold text-accent" onClick={onBack}>
            Back to adding from another device
          </button>
          <span className="mt-2 block">
            Lost the key and every device? We can&apos;t open your notebook, but we can reset your account so you start again empty:{" "}
            <a className="font-semibold text-accent" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </span>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => void submit(e)}>
        <Field label="Recovery key" hint="Spaces, dashes and upper or lower case don't matter.">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" spellCheck={false} className="font-mono" />
        </Field>
        <FormError message={error} />
        <Button className="w-full" disabled={busy || !text.trim()}>
          <KeyRound size={16} aria-hidden="true" /> {busy ? "Checking…" : "Open my notebook"}
        </Button>
      </form>
    </AuthShell>
  );
}
