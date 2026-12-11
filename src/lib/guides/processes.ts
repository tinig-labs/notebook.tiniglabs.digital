import type { Process } from "@/lib/ipa/compare";

/**
 * The phonological processes the notebook suggests, with a plain definition and a Tagalog
 * example. tests/guides.test.ts checks that comparing each example suggests its process.
 */
export type ProcessGuide = {
  id: Process;
  name: string;
  group: "Substitution" | "Syllable structure" | "Other";
  what: string;
  example: { word: string; gloss: string; target: string; produced: string };
};

export const PROCESS_GUIDES: ProcessGuide[] = [
  {
    id: "fronting",
    name: "Fronting",
    group: "Substitution",
    what: "A sound made at the back of the mouth (k, g, ng) is replaced by one made further forward, usually t, d or n.",
    example: { word: "kama", gloss: "bed", target: "ˈkama", produced: "ˈtama" },
  },
  {
    id: "backing",
    name: "Backing",
    group: "Substitution",
    what: "A sound made at the front of the mouth (t, d, s, n) is replaced by one made at the back, usually k or g.",
    example: { word: "tasa", gloss: "cup", target: "ˈtasa", produced: "ˈkasa" },
  },
  {
    id: "stopping",
    name: "Stopping",
    group: "Substitution",
    what: "A fricative or affricate, where the air flows continuously (s, h, ch), is replaced by a stop, where the air is blocked (t, d, p, b).",
    example: { word: "sabon", gloss: "soap", target: "saˈbon", produced: "taˈbon" },
  },
  {
    id: "gliding",
    name: "Gliding",
    group: "Substitution",
    what: "A liquid (r or l) is replaced by a glide (y or w).",
    example: { word: "rosas", gloss: "rose", target: "ˈɾosas", produced: "ˈjosas" },
  },
  {
    id: "lateralization",
    name: "Lateralisation",
    group: "Substitution",
    what: "A sound is made with air escaping over the sides of the tongue. In Tagalog this is often r said as l.",
    example: { word: "relo", gloss: "watch", target: "ˈɾelo", produced: "ˈlelo" },
  },
  {
    id: "deaffrication",
    name: "Deaffrication",
    group: "Substitution",
    what: "An affricate (ch, j) loses its stop part and becomes a fricative, such as ch said as s.",
    example: { word: "tsinelas", gloss: "slippers", target: "t͡ʃiˈnelas", produced: "siˈnelas" },
  },
  {
    id: "affrication",
    name: "Affrication",
    group: "Substitution",
    what: "A fricative gains a stop part and becomes an affricate, such as s said as ch.",
    example: { word: "sapatos", gloss: "shoes", target: "sapaˈtos", produced: "t͡ʃapaˈtos" },
  },
  {
    id: "glottal",
    name: "Glottal replacement",
    group: "Substitution",
    what: "A consonant is replaced by a glottal stop, the catch in the throat between the vowels of uh-oh.",
    example: { word: "tubig", gloss: "water", target: "ˈtubiɡ", produced: "ˈtuʔiɡ" },
  },
  {
    id: "devoicing",
    name: "Devoicing",
    group: "Substitution",
    what: "A voiced consonant (b, d, g) is said without voice, as its voiceless partner (p, t, k).",
    example: { word: "bola", gloss: "ball", target: "ˈbola", produced: "ˈpola" },
  },
  {
    id: "voicing",
    name: "Voicing",
    group: "Substitution",
    what: "A voiceless consonant (p, t, k) is said with voice, as its voiced partner (b, d, g).",
    example: { word: "pera", gloss: "money", target: "ˈpeɾa", produced: "ˈbeɾa" },
  },
  {
    id: "denasalization",
    name: "Denasalisation",
    group: "Substitution",
    what: "A nasal (m, n, ng) is said without air through the nose, as a stop made in the same place (b, d, g).",
    example: { word: "manok", gloss: "chicken", target: "maˈnok", produced: "baˈnok" },
  },
  {
    id: "nasalization",
    name: "Nasalisation",
    group: "Substitution",
    what: "A consonant that should be oral is said through the nose, such as b said as m.",
    example: { word: "bahay", gloss: "house", target: "ˈbahaj", produced: "ˈmahaj" },
  },
  {
    id: "final",
    name: "Final consonant deletion",
    group: "Syllable structure",
    what: "The consonant at the end of a word is left out.",
    example: { word: "manok", gloss: "chicken", target: "maˈnok", produced: "maˈno" },
  },
  {
    id: "initial",
    name: "Initial consonant deletion",
    group: "Syllable structure",
    what: "The consonant at the start of a word is left out.",
    example: { word: "bola", gloss: "ball", target: "ˈbola", produced: "ˈola" },
  },
  {
    id: "cluster",
    name: "Cluster reduction",
    group: "Syllable structure",
    what: "One consonant of a cluster, two or more consonants in a row, is left out.",
    example: { word: "plato", gloss: "plate", target: "ˈplato", produced: "ˈpato" },
  },
  {
    id: "vowel",
    name: "Vowel change",
    group: "Other",
    what: "One vowel is said as another. In Tagalog, e and i, and o and u, often vary between speakers, so check against the patient's community first.",
    example: { word: "baso", gloss: "glass", target: "ˈbaso", produced: "ˈbasa" },
  },
];
