# Development

## Local

```bash
npm install
cp .dev.vars.example .dev.vars   # and .env for drizzle-kit
npm run dev                       # http://localhost:3000
npm run preview                   # full Workers build + service worker, via wrangler
```

### Encryption model

End-to-end: the notebook key is made on a user's first device and never reaches the server
(`src/lib/crypto/e2ee.ts`). The server keeps its fingerprint (`user_keys.key_id`) and a copy
wrapped under the user's recovery key, which it can't open. New devices get the key from an
existing device (`/app/pair`, ECDH with a code that pins the new device's public key). Writes from a
device with an outdated key are refused (`KEY_CHANGED`). Transcription clips are sealed on the
device to the Modal worker's public key (`MODAL_SEAL_PUBLIC_KEY` in `src/lib/constants.ts`; the
private half is the Modal secret `SEAL_PRIVATE_KEY`, made with `python modal/gen_seal_key.py`), and
Modal seals the IPA back to a key kept inside the encrypted recording.

`NOTEBOOK_KEK` is only for accounts from before end-to-end encryption: `/api/keys` hands their old
key to a device once, the device re-encrypts everything under a new key, and the server copy is
deleted. Once `select count(*) from user_keys where wrapped_dek is not null` is 0, delete the
secret, `src/lib/crypto/server.ts` and the `wrapped_dek`/`kek_version` columns. Until then keep it as before
(different for dev and production, a copy offline, never in the repo).

## First-time infrastructure

1. **Neon**: project in `aws-ap-southeast-1` (Singapore). Enable Neon Auth with **email OTP**, turn off
   email + password sign-up, set the `send.otp` webhook to `https://notebook.tiniglabs.digital/api/neon-auth-webhook`,
   and add `notebook.tiniglabs.digital` as a trusted domain. Then `npm run db:migrate`.
   **Also set the email provider to Custom SMTP** (Azure: `smtp.azurecomm.net:587`, user `collect-smtp`,
   sender `no-reply@tiniglabs.digital`). Neon calls the `send.otp` webhook only for addresses with no
   account yet; returning users get Neon's own email, which without SMTP comes from a shared sender that
   doesn't reliably arrive. Configure the webhook only after the domain resolves (Neon pins its IPs).
2. **R2**: buckets `tinig-notebook-audio` (private, no public domain, location hint APAC) and
   `tinig-notebook-cache`. Audio goes through the Worker binding, so no S3 keys or CORS are needed.
3. **Modal**: `modal secret create tinig-notebook-phonemes PHONEMES_TOKEN=<random>` then
   `npm run deploy:modal`. Put the URL and token in `MODAL_ENDPOINT_URL` / `MODAL_TOKEN`.
   After that, a merge to `main` that touches `modal/` redeploys it (`.github/workflows/deploy-modal.yml`),
   using the `MODAL_TOKEN_ID` / `MODAL_TOKEN_SECRET` repo secrets from `modal token new`.
4. **Secrets**: fill `.dev.vars` with production values, `node scripts/push-secrets.mjs`.
5. **Deploy**: push to `main` (GitHub Actions) or `npm run deploy`. The custom domain is created from `wrangler.jsonc`.
6. **Admins**: `ADMIN_EMAILS` can always sign in and see `/admin`, where emails are blocked. Anyone else
   can sign up; Turnstile guards the code request.

Migrations are not run by CI: run `npm run db:migrate` before the deploy that needs them.

## Conventions

- Colours, radii and fonts only from the tokens in `src/app/globals.css` (see [BRAND.md](BRAND.md)); components from `src/components/ui`.
- Logos only from `public/brand/` via `src/components/brand.tsx`: the Arch n for the notebook, the Echo t for tinig labs.
- Figtree for text, Montserrat only for "tinig labs" (lowercase), Noto Sans for IPA (`.ipa`).
- Short, sentence-case copy. Prefer an icon (lucide) next to a label over a sentence.
- Layouts must work at 375 px; main navigation is the bottom tab bar on phones.
- App pages are static client shells (`/app/patient?id=…`), never server-rendered with data, so the
  service worker can serve them offline.
- Never log, audit or email patient content. The server stores ciphertext and ids only.

## Security procedures (Data Privacy Act, NPC Circulars 16-01 and 16-03)

- **Access**: only the maintainer holds Cloudflare, Neon and Modal access, with 2FA. None of these
  hold users' notebook keys. `SEAL_PRIVATE_KEY` (Modal secret) opens clips in transit to the model:
  treat it like a production secret.
- **Transcription key rotation**: run `python modal/gen_seal_key.py`, update the Modal secret and
  `MODAL_SEAL_PUBLIC_KEY`, deploy both. Clips sealed to the old key fail and can be re-requested.
- **Lost recovery key and every device**: the notebook can't be opened by anyone. To let the user
  start again empty, delete their `records`, R2 objects and `user_keys` row (the account itself stays).
- **Lost device**: the user signs it out in Settings → Devices; its local copy is wiped on next connect.
  Blocking the email (`/admin`) stops every request at once.
- **Breach**: contain (rotate secrets, revoke sessions), assess within 24 h, notify the NPC and affected
  SLPs **within 72 hours** of discovery, record it, review. Contact: privacy@tiniglabs.digital.
- **Audit log** (`audit_log`): sign-ins per device, exports, transcriptions, deletions, access changes.
  Keep 3 years; prune older rows yearly.
- **NPC registration**: required once we process sensitive personal information of 1,000+ individuals
  (NPC Circular 2022-04). Track the patient count before leaving beta.

Have a DPO or counsel review `/privacy` and `/terms` before inviting the first users.
