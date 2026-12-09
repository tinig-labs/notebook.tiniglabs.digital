"use client";
import { useSyncExternalStore } from "react";
import { fromB64 } from "@/lib/crypto/aead";
import { openTranscription, sealForTranscription } from "@/lib/crypto/e2ee";
import { MODAL_SEAL_PUBLIC_KEY } from "@/lib/constants";
import { getMeta, ldb, setMeta, wipeLocal } from "./db";
import { clearLegacyKey, deviceId, loadKey, loadKeyId, retireKey } from "./keys";
import { nextPollDelay } from "./poll";
import {
  applyRemote,
  audioBlob,
  dropLegacyKey,
  getItem,
  hasLegacyKey,
  markRows,
  put,
  reencryptAudio,
  reencryptRows,
  setChangeHandler,
} from "./store";
import type { Item, LocalRow, Transcript } from "./types";

/**
 * Offline-first sync. Order per run: push dirty records, upload pending audio, run queued
 * transcription requests, then pull everything newer than the last server rev. Every upload
 * carries the notebook key's fingerprint; the server refuses writes from a device whose key is
 * outdated, and such a device is sent back to pairing.
 * Triggers: launch, edits (debounced), coming online, tab focus, and a background poll that
 * runs every 20 s while IPA is pending, every 60 s while the app is in use, and not at all once
 * it sits unused (./poll.ts).
 */

export type SyncState = "idle" | "syncing" | "offline" | "error" | "signed-out";
type Status = { state: SyncState; pending: number; lastSync: number | null; rekey: { done: number; total: number } | null };

let status: Status = { state: "idle", pending: 0, lastSync: null, rekey: null };
const listeners = new Set<() => void>();
const set = (s: Partial<Status>) => {
  status = { ...status, ...s };
  listeners.forEach((l) => l());
};

export function useSyncStatus() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

async function api(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("x-device-id", await deviceId());
  const keyId = await loadKeyId();
  if (keyId) headers.set("x-key-id", keyId);
  const res = await fetch(path, { ...init, headers, credentials: "same-origin", cache: "no-store" });
  const code = res.status === 409 ? ((await res.clone().json().catch(() => null)) as { code?: string } | null)?.code : undefined;
  const taken = code === "DEVICE_TAKEN";
  if (code === "KEY_CHANGED") {
    // The notebook key changed on another device. Keep this one to re-encrypt what's here, and
    // get the new key from another device.
    const k = await loadKey();
    if (k) await retireKey(k);
    location.replace("/app");
    throw new HttpError(res.status);
  }
  if (res.status === 410 || taken) {
    // 410: signed out from another device. DEVICE_TAKEN: someone else signed in on this browser.
    // Either way this copy must not stay open here.
    await wipeLocal();
    location.replace(taken ? "/sign-in" : "/sign-in?revoked=1");
    throw new HttpError(res.status);
  }
  if (!res.ok) throw new HttpError(res.status);
  return res;
}

export async function fetchAudio(id: string): Promise<Blob | null> {
  try {
    return await (await api(`/api/audio/${id}`)).blob();
  } catch {
    return null;
  }
}

async function countPending() {
  const [rows, audio] = await Promise.all([ldb().records.where("dirty").equals(1).count(), ldb().audio.where("uploaded").equals(0).count()]);
  return rows + audio;
}

type RemoteRow = Omit<LocalRow, "dirty">;

async function push() {
  for (;;) {
    const dirty = await ldb().records.where("dirty").equals(1).limit(200).toArray();
    if (!dirty.length) return;
    const res = await api("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        changes: dirty.map((r) => ({ id: r.id, kind: r.kind, parentId: r.parentId, updatedAt: r.updatedAt, deleted: r.deleted, data: r.data })),
      }),
    });
    const { applied } = (await res.json()) as { applied: string[] };
    const ok = new Set(applied);
    // Clear dirty only if the row wasn't edited again while the request was in flight.
    const sent = new Map(dirty.map((r) => [r.id, r.updatedAt]));
    const fresh = await ldb().records.where("id").anyOf([...sent.keys()]).toArray();
    const done = fresh.filter((r) => r.updatedAt === sent.get(r.id)).map((r) => r.id);
    await markRows(done, { dirty: 0 });
    // The server kept a newer copy: re-pull from just before it so the server's version lands here.
    const lost = fresh.filter((r) => !ok.has(r.id) && done.includes(r.id));
    if (lost.length) {
      const minRev = Math.min(...lost.map((r) => r.rev || 1));
      const last = (await getMeta<number>("lastRev")) ?? 0;
      await setMeta("lastRev", Math.min(last, Math.max(0, minRev - 1)));
    }
    if (dirty.length < 200) return;
  }
}

async function uploadAudio() {
  const pending = await ldb().audio.where("uploaded").equals(0).toArray();
  for (const a of pending) {
    const rec = await ldb().records.get(a.id);
    if (!rec || rec.deleted) {
      await ldb().audio.delete(a.id);
      continue;
    }
    if (rec.dirty && !rec.rev) continue; // the row must reach the server first
    await api(`/api/audio/${a.id}`, { method: "PUT", body: a.data, headers: { "content-type": "application/octet-stream" } });
    await ldb().audio.update(a.id, { uploaded: 1 });
    await markRows([a.id], { audioUploaded: true });
  }
}

/**
 * Transcription requests. The clip is sealed here to Modal's public key, so neither the server
 * nor R2 can open it; the key for Modal's answer goes into the (encrypted) recording, so any of
 * this user's devices can open the result.
 */
async function runJobs() {
  const jobs = await ldb().jobs.toArray();
  for (const j of jobs) {
    const rec = await ldb().records.get(j.id);
    const item = getItem(j.id) as Item<"recording"> | null;
    if (!rec || rec.deleted || !item) {
      await ldb().jobs.delete(j.id);
      continue;
    }
    if (!rec.rev) continue; // the row must reach the server first
    if (!MODAL_SEAL_PUBLIC_KEY) {
      console.error("transcription is off: MODAL_SEAL_PUBLIC_KEY is not set");
      await ldb().jobs.delete(j.id);
      await markRows([j.id], { ipaStatus: "failed" });
      continue;
    }
    const wav = await audioBlob(j.id, fetchAudio).catch(() => null);
    if (!wav) continue; // not on this device and not downloadable yet
    const { sealed, ephPub, respKey } = await sealForTranscription(fromB64(MODAL_SEAL_PUBLIC_KEY), j.id, new Uint8Array(await wav.arrayBuffer()));
    await put("recording", j.id, { ...item.value, ipaJob: { respKey, at: Date.now() } }, item.parentId);
    try {
      await api(`/api/recordings/${j.id}/ipa-input`, {
        method: "PUT",
        body: new Blob([sealed]),
        headers: { "content-type": "application/octet-stream", "x-eph-pub": ephPub },
      });
      await api(`/api/recordings/${j.id}/transcribe`, { method: "POST" });
      await ldb().jobs.delete(j.id);
      await markRows([j.id], { ipaStatus: "queued", ipaResult: null });
    } catch (e) {
      if (e instanceof HttpError && (e.status === 404 || e.status === 409)) continue; // not on the server yet
      if (e instanceof HttpError && e.status === 429) return; // rate limited: the rest wait for the next sync
      throw e;
    }
  }
}

type SealedIpa = { model: string; ipa: string; segments: Transcript["segments"] };

/** Opens Modal's sealed answers and saves them as transcript records. True if any were saved. */
async function finishTranscripts() {
  const rows = await ldb()
    .records.where("kind")
    .equals("recording")
    .filter((r) => !r.deleted && !!r.ipaResult)
    .toArray();
  let saved = false;
  for (const r of rows) {
    const item = getItem(r.id) as Item<"recording"> | null;
    const job = item?.value.ipaJob;
    if (!item || !job) continue; // the request came from a device whose recording hasn't synced here yet
    let res: SealedIpa;
    try {
      res = await openTranscription<SealedIpa>(job.respKey, r.id, r.ipaResult!);
    } catch (e) {
      console.warn("transcription answer doesn't match the latest request", r.id, e);
      continue;
    }
    const transcript: Transcript = { recordingId: r.id, model: res.model, ipa: res.ipa, segments: res.segments, createdAt: Date.now() };
    await put("transcript", `t_${r.id}`, transcript, r.id);
    const { ipaJob: _done, ...rest } = item.value;
    void _done;
    await put("recording", r.id, rest, item.parentId);
    await markRows([r.id], { ipaResult: null });
    saved = true;
  }
  return saved;
}

// ---- Re-encryption after a key change ----------------------------------------------------------

/**
 * While this device still holds the previous key (an account from before end-to-end encryption,
 * or a key change on another device), everything under it is re-encrypted under the current key
 * and uploaded again: records first, then every clip (downloaded if it isn't here). The old key
 * is dropped once nothing needs it. Runs in the background; the notebook stays usable.
 */
async function rekeyAudio() {
  const done = new Set((await getMeta<string[]>("rekeyAudio")) ?? []);
  const recs = await ldb()
    .records.where("kind")
    .equals("recording")
    .filter((r) => !r.deleted)
    .toArray();
  let complete = true;
  set({ rekey: { done: done.size, total: recs.length } });
  for (const r of recs) {
    if (done.has(r.id)) continue;
    let enc = (await ldb().audio.get(r.id))?.data ?? null;
    if (!enc && r.audioUploaded) {
      try {
        enc = await (await api(`/api/audio/${r.id}`)).blob();
      } catch (e) {
        if (!(e instanceof HttpError && e.status === 404)) throw e;
      }
    }
    if (enc && !(await reencryptAudio(r.id, enc))) {
      console.error("clip opens with neither key", r.id);
      complete = false;
      continue;
    }
    if (!enc && r.audioUploaded) {
      complete = false;
      continue;
    }
    done.add(r.id);
    if (done.size % 5 === 0) await setMeta("rekeyAudio", [...done]);
    set({ rekey: { done: done.size, total: recs.length } });
  }
  await setMeta("rekeyAudio", [...done]);
  return complete;
}

async function finishRekey(rowsOk: boolean, audioOk: boolean) {
  if (!rowsOk || !audioOk || (await countPending()) > 0) return;
  await clearLegacyKey();
  await ldb().meta.delete("rekeyAudio");
  dropLegacyKey();
  set({ rekey: null });
}

async function pull() {
  for (;;) {
    const since = (await getMeta<number>("lastRev")) ?? 0;
    const res = await api(`/api/sync?since=${since}`);
    const { rows, more, rev } = (await res.json()) as { rows: RemoteRow[]; more: boolean; rev: number };
    await applyRemote(rows);
    await setMeta("lastRev", rev);
    if (!more) return;
  }
}

let running: Promise<void> | null = null;
let again = false;

export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      if (!navigator.onLine) {
        set({ state: "offline", pending: await countPending() });
        break;
      }
      set({ state: "syncing" });
      try {
        const legacy = hasLegacyKey();
        // Nothing under an old key leaves this device.
        if (legacy) await reencryptRows();
        const hadWork = (await countPending()) > 0 || (await ldb().jobs.count()) > 0;
        await push();
        // Push first so rows exist on the server; pull brings revs that unblock audio uploads.
        await pull();
        let more = await finishTranscripts();
        let rowsOk = true;
        let audioOk = true;
        if (legacy) {
          rowsOk = (await reencryptRows()) === 0;
          audioOk = await rekeyAudio();
          more = true;
        }
        if (hadWork || more) {
          await push();
          await uploadAudio();
          await runJobs();
          await pull();
          if (await finishTranscripts()) await push();
        }
        if (legacy) await finishRekey(rowsOk, audioOk);
        set({ state: "idle", lastSync: Date.now(), pending: await countPending() });
      } catch (e) {
        const st = e instanceof HttpError && e.status === 401 ? "signed-out" : navigator.onLine ? "error" : "offline";
        set({ state: st, pending: await countPending() });
        if (st === "error") console.error("sync failed", e);
      }
    } while (again);
  })().finally(() => {
    running = null;
    afterSync();
  });
  return running;
}

/** Ask for IPA. Works offline: the request waits in the queue until audio is uploaded. */
export async function requestTranscription(id: string) {
  await ldb().jobs.put({ id, kind: "transcribe", at: Date.now() });
  await markRows([id], { ipaStatus: "queued" });
  void syncNow();
}

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  let t: ReturnType<typeof setTimeout> | undefined;
  setChangeHandler(() => {
    clearTimeout(t);
    t = setTimeout(() => void syncNow(), 800);
    void countPending().then((pending) => set({ pending }));
  });
  // Background triggers (focus, timer) skip if a sync just ran; edits and reconnects always sync.
  const soft = () => {
    if (document.visibilityState !== "visible" || running) return;
    if (status.lastSync && Date.now() - status.lastSync < 15_000) return;
    void syncNow();
  };
  addEventListener("online", () => void syncNow());
  addEventListener("offline", () => set({ state: "offline" }));
  document.addEventListener("visibilitychange", () => {
    soft();
    void schedulePoll();
  });

  // Background polling: fast while IPA is pending, normal while someone is using the app, none
  // once the tab sits unused (src/lib/local/poll.ts).
  let lastInputAt = Date.now();
  let poll: ReturnType<typeof setTimeout> | undefined;
  let pollAt = 0;
  const schedulePoll = async () => {
    const pending = (await ldb().jobs.count()) > 0 || (await hasQueuedIpa());
    const delay = nextPollDelay({ pending, lastInputAt, now: Date.now() });
    if (delay === null) {
      clearTimeout(poll);
      pollAt = 0;
      return;
    }
    // Keep an earlier timer that is already set; replace a later one.
    if (pollAt && pollAt <= Date.now() + delay) return;
    clearTimeout(poll);
    pollAt = Date.now() + delay;
    poll = setTimeout(() => {
      pollAt = 0;
      soft();
      void schedulePoll();
    }, delay);
  };
  const onInput = () => {
    const wasIdle = pollAt === 0;
    lastInputAt = Date.now();
    if (wasIdle) {
      soft(); // back after a quiet spell: catch up now
      void schedulePoll();
    }
  };
  for (const ev of ["pointerdown", "keydown", "touchstart", "wheel"]) addEventListener(ev, onInput, { passive: true });
  afterSync = () => void schedulePoll();
  void syncNow();
}

/** Re-arms background polling after each run (set by startSync). */
let afterSync: () => void = () => {};

async function hasQueuedIpa() {
  const n = await ldb()
    .records.where("kind")
    .equals("recording")
    .filter((r) => !r.deleted && r.ipaStatus === "queued")
    .count();
  return n > 0;
}

export { api };
