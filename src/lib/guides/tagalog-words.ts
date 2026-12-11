/**
 * Tagalog articulation word lists, by target sound and position. Common, picturable words for
 * children. IPA is broad and phonemic, with primary stress; words with a final glottal stop are
 * left out so the lists match their spelling, and word-initial glottal stops before vowels aren't
 * written (the same convention as the notebook's Tagalog IPA suggestions). tests/guides.test.ts
 * checks every entry against the spelling rules and the position it's listed under.
 */

export type Word = { word: string; ipa: string; gloss: string };
export type Position = "initial" | "medial" | "final";

export type SoundList = {
  slug: string;
  sound: string; // IPA symbol, as matched in the words
  name: string; // how SLPs say it in English
  spelled: string; // how Tagalog spelling writes it
  words: Record<Position, Word[]>;
  note?: string;
};

/** "/s/", or "/ŋ/ (ng)" where the symbol doesn't look like the spelling, so titles match searches. */
export const soundLabel = (l: SoundList) => (l.slug === l.sound || l.slug === "g" ? `/${l.sound}/` : `/${l.sound}/ (${l.spelled})`);

const w = (word: string, ipa: string, gloss: string): Word => ({ word, ipa, gloss });

export const POSITIONS: { id: Position; label: string }[] = [
  { id: "initial", label: "Initial" },
  { id: "medial", label: "Medial" },
  { id: "final", label: "Final" },
];

export const SOUND_LISTS: SoundList[] = [
  {
    slug: "p",
    sound: "p",
    name: "P",
    spelled: "p",
    words: {
      initial: [w("papel", "paˈpel", "paper"), w("payong", "ˈpajoŋ", "umbrella"), w("pera", "ˈpeɾa", "money"), w("puno", "ˈpuno", "tree")],
      medial: [w("sapatos", "sapaˈtos", "shoes"), w("lapis", "ˈlapis", "pencil"), w("kapatid", "kapaˈtid", "sibling"), w("papaya", "paˈpaja", "papaya")],
      final: [w("ulap", "ˈulap", "cloud"), w("hanap", "ˈhanap", "search"), w("sarap", "saˈɾap", "delicious")],
    },
  },
  {
    slug: "b",
    sound: "b",
    name: "B",
    spelled: "b",
    words: {
      initial: [w("bola", "ˈbola", "ball"), w("baso", "ˈbaso", "glass"), w("bahay", "ˈbahaj", "house"), w("buhok", "buˈhok", "hair")],
      medial: [w("kabayo", "kaˈbajo", "horse"), w("sabon", "saˈbon", "soap"), w("ibon", "ˈibon", "bird"), w("sibuyas", "siˈbujas", "onion")],
      final: [],
    },
    note: "/b/ rarely ends a Tagalog word, so there's no final list.",
  },
  {
    slug: "t",
    sound: "t",
    name: "T",
    spelled: "t",
    words: {
      initial: [w("tasa", "ˈtasa", "cup"), w("tubig", "ˈtubiɡ", "water"), w("tinapay", "tiˈnapaj", "bread"), w("tuta", "ˈtuta", "puppy")],
      medial: [w("mata", "ˈmata", "eye"), w("gatas", "ˈɡatas", "milk"), w("patatas", "paˈtatas", "potato"), w("sitaw", "ˈsitaw", "string beans")],
      final: [w("pusit", "ˈpusit", "squid"), w("kumot", "ˈkumot", "blanket"), w("aklat", "akˈlat", "book"), w("sulat", "ˈsulat", "letter")],
    },
  },
  {
    slug: "d",
    sound: "d",
    name: "D",
    spelled: "d",
    words: {
      initial: [w("daga", "ˈdaɡa", "rat"), w("dahon", "ˈdahon", "leaf"), w("damit", "daˈmit", "clothes"), w("daliri", "daˈliɾi", "finger")],
      medial: [w("kandila", "kanˈdila", "candle"), w("adobo", "aˈdobo", "adobo"), w("bundok", "bunˈdok", "mountain"), w("sardinas", "saɾˈdinas", "sardines")],
      final: [w("kapatid", "kapaˈtid", "sibling"), w("bakod", "ˈbakod", "fence"), w("tuhod", "ˈtuhod", "knee")],
    },
  },
  {
    slug: "k",
    sound: "k",
    name: "K",
    spelled: "k",
    words: {
      initial: [w("kama", "ˈkama", "bed"), w("kabayo", "kaˈbajo", "horse"), w("kamay", "kaˈmaj", "hand"), w("kuneho", "kuˈneho", "rabbit")],
      medial: [w("baka", "ˈbaka", "cow"), w("sako", "ˈsako", "sack"), w("pakpak", "pakˈpak", "wing"), w("bulaklak", "bulakˈlak", "flower")],
      final: [w("manok", "maˈnok", "chicken"), w("buhok", "buˈhok", "hair"), w("bundok", "bunˈdok", "mountain"), w("bulaklak", "bulakˈlak", "flower")],
    },
  },
  {
    slug: "g",
    sound: "ɡ",
    name: "G",
    spelled: "g",
    words: {
      initial: [w("gatas", "ˈɡatas", "milk"), w("gulay", "ˈɡulaj", "vegetables"), w("gunting", "ˈɡuntiŋ", "scissors"), w("gitara", "ɡiˈtaɾa", "guitar")],
      medial: [w("saging", "ˈsaɡiŋ", "banana"), w("daga", "ˈdaɡa", "rat"), w("bigas", "ˈbiɡas", "uncooked rice"), w("regalo", "ɾeˈɡalo", "gift")],
      final: [w("tubig", "ˈtubiɡ", "water"), w("itlog", "itˈloɡ", "egg"), w("sahig", "ˈsahiɡ", "floor"), w("bibig", "ˈbibiɡ", "mouth")],
    },
  },
  {
    slug: "m",
    sound: "m",
    name: "M",
    spelled: "m",
    words: {
      initial: [w("mata", "ˈmata", "eye"), w("mesa", "ˈmesa", "table"), w("manok", "maˈnok", "chicken"), w("mangga", "ˈmaŋɡa", "mango")],
      medial: [w("kama", "ˈkama", "bed"), w("lamesa", "laˈmesa", "table"), w("kumot", "ˈkumot", "blanket"), w("damit", "daˈmit", "clothes")],
      final: [w("inom", "ˈinom", "drink"), w("ulam", "ˈulam", "viand"), w("dilim", "diˈlim", "darkness"), w("gutom", "ˈɡutom", "hungry")],
    },
  },
  {
    slug: "n",
    sound: "n",
    name: "N",
    spelled: "n",
    words: {
      initial: [w("nanay", "ˈnanaj", "mother"), w("niyog", "ˈnijoɡ", "coconut"), w("numero", "nuˈmeɾo", "number"), w("ninong", "ˈninoŋ", "godfather")],
      medial: [w("kanin", "ˈkanin", "cooked rice"), w("tinapay", "tiˈnapaj", "bread"), w("kandila", "kanˈdila", "candle"), w("kuneho", "kuˈneho", "rabbit")],
      final: [w("sabon", "saˈbon", "soap"), w("ibon", "ˈibon", "bird"), w("dahon", "ˈdahon", "leaf"), w("kanin", "ˈkanin", "cooked rice")],
    },
  },
  {
    slug: "ng",
    sound: "ŋ",
    name: "NG",
    spelled: "ng",
    words: {
      initial: [w("ngipin", "ˈŋipin", "teeth"), w("nguso", "ˈŋuso", "snout"), w("ngayon", "ŋaˈjon", "now")],
      medial: [w("mangga", "ˈmaŋɡa", "mango"), w("langgam", "laŋˈɡam", "ant"), w("singsing", "siŋˈsiŋ", "ring"), w("dingding", "diŋˈdiŋ", "wall")],
      final: [w("saging", "ˈsaɡiŋ", "banana"), w("payong", "ˈpajoŋ", "umbrella"), w("gunting", "ˈɡuntiŋ", "scissors"), w("singsing", "siŋˈsiŋ", "ring")],
    },
    note: "Tagalog spells this one sound with two letters, ng. Unlike English, it can start a word.",
  },
  {
    slug: "s",
    sound: "s",
    name: "S",
    spelled: "s",
    words: {
      initial: [w("saging", "ˈsaɡiŋ", "banana"), w("sabon", "saˈbon", "soap"), w("sapatos", "sapaˈtos", "shoes"), w("sibuyas", "siˈbujas", "onion")],
      medial: [w("baso", "ˈbaso", "glass"), w("mesa", "ˈmesa", "table"), w("kusina", "kuˈsina", "kitchen"), w("bisikleta", "bisikˈleta", "bicycle")],
      final: [w("lapis", "ˈlapis", "pencil"), w("bigas", "ˈbiɡas", "uncooked rice"), w("tsinelas", "t͡ʃiˈnelas", "slippers"), w("pulis", "ˈpulis", "police")],
    },
  },
  {
    slug: "l",
    sound: "l",
    name: "L",
    spelled: "l",
    words: {
      initial: [w("lapis", "ˈlapis", "pencil"), w("lamesa", "laˈmesa", "table"), w("langgam", "laŋˈɡam", "ant"), w("lobo", "ˈlobo", "balloon")],
      medial: [w("bola", "ˈbola", "ball"), w("kalabasa", "kalaˈbasa", "squash"), w("bulaklak", "bulakˈlak", "flower"), w("gulay", "ˈɡulaj", "vegetables")],
      final: [w("papel", "paˈpel", "paper"), w("asul", "aˈsul", "blue"), w("kuhol", "kuˈhol", "snail"), w("pastel", "pasˈtel", "pastry")],
    },
  },
  {
    slug: "r",
    sound: "ɾ",
    name: "R",
    spelled: "r",
    words: {
      initial: [w("regalo", "ɾeˈɡalo", "gift"), w("relo", "ˈɾelo", "watch"), w("rosas", "ˈɾosas", "rose"), w("radyo", "ˈɾad͡ʒo", "radio")],
      medial: [w("daliri", "daˈliɾi", "finger"), w("gitara", "ɡiˈtaɾa", "guitar"), w("pera", "ˈpeɾa", "money"), w("araw", "ˈaɾaw", "sun")],
      final: [],
    },
    note: "Tagalog r is usually a tap, [ɾ], and many speakers also use a trill, [r]; the notebook accepts either. It rarely ends a Tagalog word, so there's no final list.",
  },
];

/** Rows for the notebook's library import: text, type, ipa, also_accept, sets, notes. */
export function soundListCsvRows(list: SoundList): string[][] {
  const rows = [["text", "type", "ipa", "also_accept", "sets", "notes"]];
  for (const { id, label } of POSITIONS)
    for (const x of list.words[id]) rows.push([x.word, "word", x.ipa, "", `Tagalog /${list.sound}/; /${list.sound}/ ${label.toLowerCase()}`, x.gloss]);
  return rows;
}
