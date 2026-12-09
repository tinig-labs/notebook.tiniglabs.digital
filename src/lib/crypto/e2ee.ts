/**
 * End-to-end key handling. The notebook key K (AES-256-GCM) is made on the user's first device
 * and only ever leaves a device wrapped:
 *   - for a new device of the same user (pairing: ECDH P-256 + HKDF-SHA256 + AES-GCM),
 *   - under the user's recovery key (32 random bytes the user writes down),
 * and audio for transcription is sealed to the Modal worker's public key, with the result sealed
 * back under a key only the user's devices hold. The server stores and forwards ciphertext only.
 *
 * Browser-only in practice, but plain WebCrypto so tests run under Node.
 * Python counterpart of the transcription seal: modal/notebook_phonemes.py (seal_* helpers).
 */
import { fromB64, open, seal, toB64 } from "./aead";

const enc = new TextEncoder();
const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;

const buf = (b: Uint8Array) => b as Uint8Array<ArrayBuffer>;

async function hkdf(ikm: Uint8Array, salt: Uint8Array, info: string, usage: KeyUsage[] = ["encrypt", "decrypt"], extractable = false) {
  const base = await crypto.subtle.importKey("raw", buf(ikm), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: buf(salt), info: enc.encode(info) },
    base,
    { name: "AES-GCM", length: 256 },
    extractable,
    usage,
  );
}

// ---- The notebook key ---------------------------------------------------------------------------

/** Extractable, so it can be wrapped for the user's other devices and their recovery key. */
export const generateNotebookKey = () => crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]) as Promise<CryptoKey>;

export const importNotebookKey = (raw: Uint8Array) => crypto.subtle.importKey("raw", buf(raw), "AES-GCM", true, ["encrypt", "decrypt"]);

/**
 * Public fingerprint of K (16 bytes, hex). The server keeps it so a device holding an old or
 * wrong key is stopped before it uploads anything; it reveals nothing about K.
 */
export async function keyId(k: CryptoKey) {
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", k));
  const base = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveBits"]);
  raw.fill(0);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: enc.encode("tinig-key-id") }, base, 128);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Base32 (Crockford alphabet: no I, L, O, U, so codes are easy to read aloud and type) --------

const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function toBase32(bytes: Uint8Array) {
  let out = "";
  let bits = 0;
  let v = 0;
  for (const b of bytes) {
    v = (v << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(v >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(v << (5 - bits)) & 31];
  return out;
}

export function fromBase32(s: string, byteLength: number) {
  const clean = s
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  const out = new Uint8Array(byteLength);
  let bits = 0;
  let v = 0;
  let i = 0;
  for (const c of clean) {
    const n = B32.indexOf(c);
    if (n < 0) throw new Error("Invalid character in code");
    v = (v << 5) | n;
    bits += 5;
    if (bits >= 8) {
      if (i < byteLength) out[i++] = (v >>> (bits - 8)) & 255;
      bits -= 8;
    }
  }
  if (i !== byteLength) throw new Error("Code is the wrong length");
  return out;
}

/** "ABCD-EFGH-…" for display. */
export const groupCode = (s: string, n = 4) => s.match(new RegExp(`.{1,${n}}`, "g"))?.join("-") ?? s;

// ---- Recovery key -------------------------------------------------------------------------------

export const RECOVERY_BYTES = 32;

export function newRecoveryKey() {
  return crypto.getRandomValues(new Uint8Array(RECOVERY_BYTES));
}

/** 52 base32 characters in groups of four. */
export const formatRecoveryKey = (r: Uint8Array) => groupCode(toBase32(r));
export const parseRecoveryKey = (s: string) => fromBase32(s, RECOVERY_BYTES);

const recoveryAad = (userId: string) => `recovery:${userId}`;

export async function wrapForRecovery(k: CryptoKey, recovery: Uint8Array, userId: string) {
  const wk = await hkdf(recovery, enc.encode(userId), "tinig-recovery");
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", k));
  const out = toB64(await seal(wk, raw, recoveryAad(userId)));
  raw.fill(0);
  return out;
}

/** Throws if the recovery key is wrong. */
export async function unwrapWithRecovery(wrapped: string, recovery: Uint8Array, userId: string) {
  const wk = await hkdf(recovery, enc.encode(userId), "tinig-recovery");
  const raw = await open(wk, fromB64(wrapped), recoveryAad(userId));
  const k = await importNotebookKey(raw);
  raw.fill(0);
  return k;
}

// ---- Pairing a new device -----------------------------------------------------------------------

export const generateEcdhKeyPair = () => crypto.subtle.generateKey(ECDH, false, ["deriveBits"]) as Promise<CryptoKeyPair>;
export const exportPublic = async (k: CryptoKey) => new Uint8Array(await crypto.subtle.exportKey("raw", k));
export const importPublic = (raw: Uint8Array) => crypto.subtle.importKey("raw", buf(raw), ECDH, false, []);

async function sharedSecret(priv: CryptoKey, pub: Uint8Array) {
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await importPublic(pub) }, priv, 256));
}

/** 60-bit fingerprint of the new device's public key, as 12 base32 characters. */
export async function pairFingerprint(devicePub: Uint8Array) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buf(devicePub)));
  return toBase32(h.subarray(0, 8)).slice(0, 12);
}

export const PAIR_ID = /^[0-9A-HJKMNP-TV-Z]{8}$/;

/** Base64 of an uncompressed P-256 point: 65 bytes = 87 chars + one "=". */
export const P256_PUB_B64 = /^[A-Za-z0-9+/]{87}=$/;
/** 8 base32 characters (40 bits), short enough to type. */
export const newPairId = () => toBase32(crypto.getRandomValues(new Uint8Array(5)));

/** What the new device shows: a link (for a camera) and the same thing as a typeable code. */
export const pairCode = (pairId: string, fingerprint: string) => groupCode(pairId + fingerprint);

export function parsePairCode(input: string) {
  const s = input.includes("#") ? input.slice(input.indexOf("#") + 1) : input;
  const clean = s.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (!/^[0-9A-HJKMNP-TV-Z]{20}$/.test(clean)) throw new Error("That code isn't complete. It has 20 letters and numbers.");
  return { pairId: clean.slice(0, 8), fingerprint: clean.slice(8) };
}

/** Existing device: wrap K for the new device after checking its key against the code. */
export async function wrapForDevice(k: CryptoKey, pairId: string, devicePub: Uint8Array, expectedFingerprint: string) {
  if ((await pairFingerprint(devicePub)) !== expectedFingerprint) throw new Error("This code doesn't match the device asking to join. Start again on the new device.");
  const eph = await generateEcdhKeyPair();
  const wk = await hkdf(await sharedSecret(eph.privateKey, devicePub), enc.encode(pairId), "tinig-pair");
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", k));
  const wrapped = toB64(await seal(wk, raw, `pair:${pairId}`));
  raw.fill(0);
  return { ephPub: toB64(await exportPublic(eph.publicKey)), wrapped };
}

/** New device: open what the existing device sent. */
export async function unwrapFromDevice(devicePriv: CryptoKey, pairId: string, ephPubB64: string, wrapped: string) {
  const wk = await hkdf(await sharedSecret(devicePriv, fromB64(ephPubB64)), enc.encode(pairId), "tinig-pair");
  const raw = await open(wk, fromB64(wrapped), `pair:${pairId}`);
  const k = await importNotebookKey(raw);
  raw.fill(0);
  return k;
}

// ---- Transcription seal (device <-> Modal) ------------------------------------------------------

export const ipaReqAad = (recordingId: string) => `ipa-req:${recordingId}`;
export const ipaRespAad = (recordingId: string) => `ipa-resp:${recordingId}`;

/**
 * Seals audio so only the Modal worker can open it. Returns the ephemeral public key (sent along)
 * and the raw response key, which the caller keeps inside the encrypted recording so any of the
 * user's devices can open the result.
 */
export async function sealForTranscription(modalPub: Uint8Array, recordingId: string, wav: Uint8Array) {
  const eph = await generateEcdhKeyPair();
  const ephPub = await exportPublic(eph.publicKey);
  const shared = await sharedSecret(eph.privateKey, modalPub);
  const reqKey = await hkdf(shared, ephPub, "tinig-ipa-req");
  const respKey = await hkdf(shared, ephPub, "tinig-ipa-resp", ["encrypt", "decrypt"], true);
  shared.fill(0);
  const sealed = await seal(reqKey, wav, ipaReqAad(recordingId));
  return { sealed, ephPub: toB64(ephPub), respKey: toB64(new Uint8Array(await crypto.subtle.exportKey("raw", respKey))) };
}

export async function openTranscription<T>(respKeyB64: string, recordingId: string, sealedB64: string): Promise<T> {
  const k = await crypto.subtle.importKey("raw", fromB64(respKeyB64), "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await open(k, fromB64(sealedB64), ipaRespAad(recordingId)))) as T;
}
