import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/tool-page";
import { IpaKeyboardTool } from "@/components/tools/ipa-keyboard-tool";
import { SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const tool = TOOLS.find((t) => t.slug === "ipa-keyboard")!;

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: `${SITE_URL}${toolPath(tool.slug)}` },
};

const FAQ = [
  {
    q: "How do I add a diacritic?",
    a: "Type or tap the base symbol first, then tap the diacritic. Diacritics are combining characters, so they attach to the symbol before the cursor: t then the aspiration mark gives tʰ.",
  },
  {
    q: "Will the symbols show up when I paste them elsewhere?",
    a: "Yes. Every key inserts the standard Unicode character, the same one the IPA chart uses, so the text pastes into documents, spreadsheets and email. If a symbol shows as a box, that program's font doesn't have it: switch to a font with IPA coverage, such as Noto Sans or Charis SIL.",
  },
  {
    q: "Why is there a Tagalog tab?",
    a: "It gathers the symbols most used for Tagalog and Filipino, such as ŋ, ʔ, ɾ and the stress mark, so you don't have to hunt through the full chart.",
  },
  {
    q: "Is it free?",
    a: "Yes. It needs no account, and what you type stays in your browser.",
  },
];

export default function IpaKeyboardPage() {
  return (
    <ToolPage
      tool={tool}
      lede="Type any International Phonetic Alphabet symbol with a tap: consonants, vowels, diacritics, suprasegmentals and tones. Hover or tap a key to see its name and Unicode code point."
      faq={FAQ}
      about={
        <>
          <h2>How to use it</h2>
          <ul>
            <li>Tap a symbol to insert it at the cursor. You can also type ordinary letters straight into the box.</li>
            <li>Switch tabs for consonants, vowels, non-pulmonic sounds, diacritics, and suprasegmentals and tone.</li>
            <li>The bar under the keys names the last symbol you touched, with its Unicode code point.</li>
            <li>Backspace removes a whole symbol, including any diacritics on it.</li>
            <li>When you&apos;re done, copy the transcription and paste it wherever you need it.</li>
          </ul>

          <h2>Broad and narrow transcription</h2>
          <p>
            A broad transcription, written between slashes like /saɡiŋ/, records the sounds that change meaning. A narrow
            transcription, written in square brackets like [ˈsaɡiŋ], adds detail with diacritics: aspiration, nasalisation,
            dentalisation, breathy voice and more. For speech sound assessment you&apos;ll usually want narrow detail for what a
            patient produced, so distortions are on record.
          </p>

          <h2>Turning IPA into scores</h2>
          <p>
            Once you have a target and what the patient said, the <Link href={toolPath("pcc-calculator")} className="text-accent underline">PCC calculator</Link>{" "}
            lines them up sound by sound and counts the consonants correct. For Tagalog and Filipino words, the{" "}
            <Link href={toolPath("tagalog-ipa")} className="text-accent underline">Tagalog to IPA converter</Link> drafts the target from the spelling.
          </p>
        </>
      }
    >
      <IpaKeyboardTool />
    </ToolPage>
  );
}
