"use client";
import { fromB64 } from "@/lib/crypto/aead";
import { getMeta, ldb, setMeta } from "./db";

export type Me = { id: string; email: string; name: string; admin: boolean };

/** Random id for this install; sent with every sync so a lost device can be signed out. */
export async function deviceId() {
  let id = await getMeta<string>("deviceId");
  if (!id) {
    const b = crypto.getRandomValues(new Uint8Array(18));
    id = btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    await setMeta("deviceId", id);
  }
  return id;
}

/**
 * Key material on this device (IndexedDB "meta"):
 *   key       the notebook key, made on the user's first device; never sent to the server
 *   keyId     its public fingerprint, compared with the server's to spot an outdated key
 *   legacyKey the key from before end-to-end encryption (or before a key change), kept only
 *             until everything here and on the server is re-encrypted (src/lib/local/rekey.ts)
 *   pairing   this device's half of an unfinished pairing request
 */
export const loadKey = () => getMeta<CryptoKey>("key");
export const loadKeyId = () => getMeta<string>("keyId");
export const loadLegacyKey = () => getMeta<CryptoKey>("legacyKey");
export const loadMe = () => getMeta<Me>("me");

export async function storeNotebookKey(key: CryptoKey, keyId: string) {
  await ldb().transaction("rw", ldb().meta, async () => {
    await setMeta("key", key);
    await setMeta("keyId", keyId);
    await ldb().meta.delete("pairing");
  });
}

/** Keeps a key that is no longer current, so data still under it can be read and re-encrypted. */
export async function retireKey(key: CryptoKey) {
  await ldb().transaction("rw", ldb().meta, async () => {
    if (!(await getMeta("legacyKey"))) await setMeta("legacyKey", key);
    await ldb().meta.delete("key");
    await ldb().meta.delete("keyId");
  });
}

/** The pre-E2EE server-held key, as handed over once by /api/keys. Usable here, not exportable. */
export async function storeLegacyKey(rawB64: string) {
  if (await getMeta("legacyKey")) return;
  const raw = fromB64(rawB64);
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  raw.fill(0);
  await setMeta("legacyKey", key);
}

export const clearLegacyKey = () => ldb().meta.delete("legacyKey");

/** Records who is signed in here; `switched` means a different person than last time. */
export async function storeMe(me: Me) {
  const prev = await getMeta<Me>("me");
  await setMeta("me", me);
  return { switched: !!prev && prev.id !== me.id };
}

export type PendingPairing = { pairId: string; priv: CryptoKey; pub: string; expiresAt: number };
export const loadPairing = () => getMeta<PendingPairing>("pairing");
export const savePairing = (p: PendingPairing) => setMeta("pairing", p);
export const clearPairing = () => ldb().meta.delete("pairing");
