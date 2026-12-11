/**
 * The free public tools. Each runs entirely in the browser: nothing typed into them is sent
 * anywhere, and they never touch the notebook's local store. The sitemap and the /tools hub read
 * this list.
 */
export type Tool = {
  slug: string;
  name: string; // the tool's name on cards and in breadcrumbs
  title: string; // the page title (the layout adds the site name)
  description: string; // search snippet, under 160 characters
  summary: string; // one line for cards
};

export const TOOLS: Tool[] = [
  {
    slug: "ipa-keyboard",
    name: "IPA keyboard",
    title: "IPA keyboard online: type phonetic symbols",
    description:
      "Free online IPA keyboard. Tap to type any International Phonetic Alphabet symbol or diacritic, see its name and Unicode code, and copy your transcription.",
    summary: "Type any IPA symbol or diacritic, see its name, and copy the transcription.",
  },
  {
    slug: "tagalog-ipa",
    name: "Tagalog to IPA converter",
    title: "Tagalog to IPA converter",
    description:
      "Turn Tagalog and Filipino spelling into a broad IPA transcription, free. See the spelling rules it uses, then copy it or check a patient's production against it.",
    summary: "Turn Tagalog and Filipino spelling into a broad IPA transcription.",
  },
  {
    slug: "pcc-calculator",
    name: "PCC calculator",
    title: "PCC calculator: percent consonants correct from IPA",
    description:
      "Free percent consonants correct (PCC) calculator for SLPs. Compare target and produced IPA and see each substitution, omission, distortion and addition.",
    summary: "Compare target and produced IPA: PCC, SODA errors and likely phonological processes.",
  },
];

export const toolPath = (slug: string) => `/tools/${slug}`;
