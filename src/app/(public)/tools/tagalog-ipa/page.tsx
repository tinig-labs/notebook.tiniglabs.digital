import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/tool-page";
import { TagalogIpaTool } from "@/components/tools/tagalog-ipa-tool";
import { SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const tool = TOOLS.find((t) => t.slug === "tagalog-ipa")!;

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: `${SITE_URL}${toolPath(tool.slug)}` },
};

// The spelling rules, as src/lib/ipa/g2p-tl.ts applies them.
const RULES: [string, string, string][] = [
  ["ng", "ŋ", "ngipin → /ŋipin/"],
  ["ny, ñ", "ɲ", "Santo Niño → /santo niɲo/"],
  ["ch, ts", "t͡ʃ", "tsinelas → /t͡ʃinelas/"],
  ["sy", "ʃ", "syota → /ʃota/"],
  ["dy, j", "d͡ʒ", "dyip → /d͡ʒip/"],
  ["r", "ɾ", "araw → /aɾaw/"],
  ["g", "ɡ", "saging → /saɡiŋ/"],
  ["y", "j", "bayan → /bajan/"],
  ["c, q", "k", "Carlos → /kaɾlos/"],
  ["x", "ks", "taxi → /taksi/"],
  ["- or ' inside a word", "ʔ", "mag-aral → /maɡʔaɾal/"],
  ["mga", "maŋa", "mga bata → /maŋa bata/"],
  ["ng (the word)", "naŋ", "kumain ng kanin → /kumain naŋ kanin/"],
];

const FAQ = [
  {
    q: "Why doesn't it add stress or glottal stops?",
    a: "Standard Tagalog spelling doesn't write them. Bata can be /ˈbata/ (child) or /baˈtaʔ/ (endure), and only context tells them apart. The converter only writes a glottal stop where the spelling shows one, with a hyphen or apostrophe, so add stress marks and final glottal stops yourself.",
  },
  {
    q: "Is this a broad or a narrow transcription?",
    a: "Broad. It writes the sounds the spelling stands for, not how a particular speaker says them. Use it as a starting target, then transcribe what your patient actually produced in narrow detail.",
  },
  {
    q: "Does it handle Taglish and English loanwords?",
    a: "Partly. It reads everything with Tagalog spelling rules, so loanwords spelled the Filipino way (like dyip or tsinelas) come out right, but English spellings (like jeep or shoes) don't. You'll see a warning when the text looks like English spelling.",
  },
  {
    q: "Where do the rules come from?",
    a: "They're ported from the Tagalog rules in epitran, an open-source transliteration library by Mortensen and colleagues (MIT license), with common Filipino spellings added: mga, ng as a word, and hyphens as glottal stops.",
  },
];

export default function TagalogIpaPage() {
  return (
    <ToolPage
      tool={tool}
      lede="Type a Tagalog or Filipino word or sentence and get a broad IPA transcription as you type. Useful for writing target words for articulation therapy, worksheets and research."
      faq={FAQ}
      about={
        <>
          <h2>The spelling rules it uses</h2>
          <p>Letters not listed here map to the IPA symbol of the same shape (a → a, k → k, and so on).</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-[0.9375rem]">
              <thead className="text-sm text-muted">
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Spelling
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    IPA
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Example
                  </th>
                </tr>
              </thead>
              <tbody>
                {RULES.map(([sp, ipa, ex]) => (
                  <tr key={sp} className="border-b border-border/60">
                    <td className="py-2 pr-4 font-semibold">{sp}</td>
                    <td className="ipa py-2 pr-4 text-lg text-accent">{ipa}</td>
                    <td className="ipa py-2">{ex}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Check the result</h2>
          <ul>
            <li>Add stress (ˈ) and any final glottal stop (ʔ) the spelling leaves out: batà is /baˈtaʔ/.</li>
            <li>Filipino speakers often vary between e and i, and o and u. Pick the vowel your patient&apos;s community uses.</li>
            <li>
              Fix any symbol with the <Link href={toolPath("ipa-keyboard")} className="text-accent underline">IPA keyboard</Link>.
            </li>
          </ul>

          <h2>Scoring a production</h2>
          <p>
            Use the result as the target in the <Link href={toolPath("pcc-calculator")} className="text-accent underline">PCC calculator</Link>,
            add what the patient said, and see the percent consonants correct and each error sound by sound.
          </p>
        </>
      }
    >
      <TagalogIpaTool />
    </ToolPage>
  );
}
