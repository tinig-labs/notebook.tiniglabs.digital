import { describe, expect, it } from "vitest";
import { fromB64, open, seal, toB64 } from "@/lib/crypto/aead";
import {
  exportPublic,
  formatRecoveryKey,
  fromBase32,
  generateEcdhKeyPair,
  generateNotebookKey,
  importNotebookKey,
  ipaReqAad,
  ipaRespAad,
  keyId,
  newPairId,
  newRecoveryKey,
  openTranscription,
  P256_PUB_B64,
  PAIR_ID,
  pairCode,
  pairFingerprint,
  parsePairCode,
  parseRecoveryKey,
  sealForTranscription,
  toBase32,
  unwrapFromDevice,
  unwrapWithRecovery,
  wrapForDevice,
  wrapForRecovery,
} from "@/lib/crypto/e2ee";

const enc = new TextEncoder();
const raw = async (k: CryptoKey) => toB64(new Uint8Array(await crypto.subtle.exportKey("raw", k)));

describe("keyId", () => {
  it("is stable for a key and differs between keys", async () => {
    const a = await generateNotebookKey();
    const b = await generateNotebookKey();
    expect(await keyId(a)).toMatch(/^[0-9a-f]{32}$/);
    expect(await keyId(a)).toBe(await keyId(await importNotebookKey(fromB64(await raw(a)))));
    expect(await keyId(a)).not.toBe(await keyId(b));
  });
});

describe("base32", () => {
  it("round-trips and forgives look-alike letters", () => {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const s = toBase32(bytes);
    expect(fromBase32(s, 32)).toEqual(bytes);
    expect(fromBase32(s.toLowerCase().replace(/0/g, "o").replace(/1/g, "l"), 32)).toEqual(bytes);
  });
});

describe("recovery key", () => {
  it("unwraps K with the right key and refuses a wrong key or user", async () => {
    const k = await generateNotebookKey();
    const r = newRecoveryKey();
    const wrapped = await wrapForRecovery(k, r, "user-1");
    const shown = formatRecoveryKey(r);
    expect(shown.replace(/-/g, "")).toHaveLength(52);
    const back = await unwrapWithRecovery(wrapped, parseRecoveryKey(shown), "user-1");
    expect(await raw(back)).toBe(await raw(k));
    await expect(unwrapWithRecovery(wrapped, newRecoveryKey(), "user-1")).rejects.toThrow();
    await expect(unwrapWithRecovery(wrapped, r, "user-2")).rejects.toThrow();
  });
});

describe("pairing", () => {
  it("hands K to the new device, and only to the key the code names", async () => {
    const k = await generateNotebookKey();
    const pairId = newPairId();
    expect(pairId).toMatch(PAIR_ID);
    const dev = await generateEcdhKeyPair();
    const devPub = await exportPublic(dev.publicKey);
    const fp = await pairFingerprint(devPub);
    const code = pairCode(pairId, fp);
    const parsed = parsePairCode(`https://example.test/app/pair#${code}`);
    expect(parsed).toEqual({ pairId, fingerprint: fp });
    expect(parsePairCode(code.toLowerCase())).toEqual(parsed);

    const { ephPub, wrapped } = await wrapForDevice(k, pairId, devPub, parsed.fingerprint);
    const got = await unwrapFromDevice(dev.privateKey, pairId, ephPub, wrapped);
    expect(await raw(got)).toBe(await raw(k));

    // A server that swaps in its own public key is caught by the fingerprint.
    const evil = await generateEcdhKeyPair();
    await expect(wrapForDevice(k, pairId, await exportPublic(evil.publicKey), parsed.fingerprint)).rejects.toThrow(/doesn't match/);
    // Bound to the pairing id.
    await expect(unwrapFromDevice(dev.privateKey, newPairId(), ephPub, wrapped)).rejects.toThrow();
  });

  it("rejects incomplete codes", () => {
    expect(() => parsePairCode("ABCD-EFGH")).toThrow();
  });
});

/** Plays Modal's part, mirroring modal/notebook_phonemes.py. */
async function modalSide(modalPriv: CryptoKey, ephPubB64: string, recordingId: string, sealed: Uint8Array, reply: unknown) {
  const ephPub = fromB64(ephPubB64);
  const pub = await crypto.subtle.importKey("raw", ephPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, modalPriv, 256);
  const base = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  const derive = (info: string) =>
    crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: ephPub, info: enc.encode(info) }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const wav = await open(await derive("tinig-ipa-req"), sealed, ipaReqAad(recordingId));
  const resp = toB64(await seal(await derive("tinig-ipa-resp"), enc.encode(JSON.stringify(reply)), ipaRespAad(recordingId)));
  return { wav, resp };
}

describe("transcription seal", () => {
  it("only Modal can read the audio, and only the device can read the result", async () => {
    const modal = await generateEcdhKeyPair();
    const modalPub = await exportPublic(modal.publicKey);
    const wav = crypto.getRandomValues(new Uint8Array(1000));
    const id = "rec_12345678";
    const { sealed, ephPub, respKey } = await sealForTranscription(modalPub, id, wav);

    const reply = { model: "m", ipa: "a b", segments: [{ start: 0, end: 1, ipa: "a b" }] };
    const { wav: seen, resp } = await modalSide(modal.privateKey, ephPub, id, sealed, reply);
    expect(seen).toEqual(wav);
    expect(await openTranscription(respKey, id, resp)).toEqual(reply);

    // Swapping the result onto another recording fails.
    await expect(openTranscription(respKey, "rec_other123", resp)).rejects.toThrow();
    // Someone without Modal's private key can't open the audio.
    const other = await generateEcdhKeyPair();
    await expect(modalSide(other.privateKey, ephPub, id, sealed, reply)).rejects.toThrow();
  });
});

describe("transcription seal, against modal/notebook_phonemes.py", async () => {
  const v = (await import("./fixtures/ipa-seal-vector.json")).default;
  it("opens a result Python sealed (modal/test_seal.py checks the other direction)", async () => {
    expect(await openTranscription(v.respKey, v.recordingId, v.sealedReply)).toEqual(v.reply);
  });
});

describe("public key format check", () => {
  it("accepts real P-256 public keys as the browser sends them", async () => {
    for (let i = 0; i < 20; i++) {
      const pub = toB64(await exportPublic((await generateEcdhKeyPair()).publicKey));
      expect(pub).toMatch(P256_PUB_B64);
    }
  });
  it("rejects the wrong length or padding", () => {
    expect("A".repeat(86) + "==").not.toMatch(P256_PUB_B64);
    expect("A".repeat(88)).not.toMatch(P256_PUB_B64);
  });
});
