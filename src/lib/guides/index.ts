import { SOUND_LISTS } from "./tagalog-words";

/** The public guides. The sitemap and the /guides hub read this list. */
export type Guide = { slug: string; name: string; title: string; description: string; summary: string };

/** When the guides' content last changed, for their structured data. */
export const GUIDES_UPDATED = "2026-12-11";

export const GUIDES: Guide[] = [
  {
    slug: "tagalog-articulation-words",
    name: "Tagalog articulation word lists",
    title: "Tagalog articulation word lists for speech therapy",
    description:
      "Free Tagalog word lists for articulation therapy, by sound and position (initial, medial, final), with IPA and English meanings. Download as CSV.",
    summary: `Picturable Tagalog words for ${SOUND_LISTS.length} sounds, by position, with IPA. Download any list as a CSV.`,
  },
  {
    slug: "phonological-processes",
    name: "Phonological processes",
    title: "Phonological processes: definitions with Tagalog examples",
    description:
      "What fronting, stopping, gliding, cluster reduction and other phonological processes are, with a Tagalog example of each, shown sound by sound.",
    summary: "Each process the notebook suggests, defined plainly, with a Tagalog example.",
  },
];

export const guidePath = (slug: string) => `/guides/${slug}`;
