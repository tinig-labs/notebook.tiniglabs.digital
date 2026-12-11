export const SITE_URL = "https://notebook.tiniglabs.digital";
export const MAIN_SITE_URL = "https://tiniglabs.digital";
export const CONTACT_EMAIL = "hello@tiniglabs.digital";
export const DPO_EMAIL = "privacy@tiniglabs.digital";

/** The site's search and link-preview description; the home page's structured data uses it too. */
export const SITE_DESCRIPTION =
  "Free recording app for speech-language pathologists: record patient speech, draft IPA transcriptions, flag errors and track PCC. Works offline, encrypted.";

/** Clips are short drills: 2 minutes is plenty and keeps phone storage and sync light. */
export const MAX_RECORDING_MS = 120_000;
export const MIN_RECORDING_MS = 300;
/** 48 kHz 16-bit mono for 2 min is ~11.5 MB; leave headroom for imports at 44.1/48 kHz. */
export const MAX_AUDIO_BYTES = 16 * 1024 * 1024;
export const IPA_MAX_ATTEMPTS = 3;
export const SYNC_BATCH = 200;

// Sign-in, app and admin pages are useless in search results.
export const NOINDEX = { index: false, follow: false } as const;

// Cloudflare Turnstile site key (public). Same widget as collect.tiniglabs.digital.
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGFTbJhzvdkMlt9m";

// The notebook's own pages in the shared footer, which adds Brand, GitHub, Terms and Privacy.
export const FOOTER_LINKS = [
  { label: "Free tools", href: "/tools" },
  { label: "Guides", href: "/guides" },
  { label: "Contact", href: `mailto:${CONTACT_EMAIL}` },
];

/**
 * Public half of the transcription key (raw P-256 point, base64). Devices seal audio to it, so
 * only the Modal worker holding the private half (Modal secret SEAL_PRIVATE_KEY) can open a clip.
 * Committed here, not fetched, so the server can't swap it. Make a pair with
 * `python modal/gen_seal_key.py`; until this is set, transcription is turned off.
 */
export const MODAL_SEAL_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_MODAL_SEAL_PUBLIC_KEY ||
  "BC5o4cnOkIXSe28vecY+/qAuWecvFKE1LsboBTs2XZIvyZnbExohR8LSZaq7MwmYAk7jYpZcqmqjZ3Fl9CRVIpI=";
