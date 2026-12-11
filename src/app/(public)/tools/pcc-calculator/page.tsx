import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/tool-page";
import { PccTool } from "@/components/tools/pcc-tool";
import { SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const tool = TOOLS.find((t) => t.slug === "pcc-calculator")!;

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: `${SITE_URL}${toolPath(tool.slug)}` },
};

const FAQ = [
  {
    q: "What is percent consonants correct (PCC)?",
    a: "PCC is the number of consonants a speaker produced correctly, divided by the number of consonants in the target, times 100. Shriberg and Kwiatkowski introduced it in 1982 as a measure of how severe a speech sound disorder is.",
  },
  {
    q: "Do distortions count as errors?",
    a: "Yes, as in the original PCC: only a consonant that matches the target counts as correct. In PCC-R (revised), distortions count as correct, so if you need PCC-R, count the distortions this calculator lists back in.",
  },
  {
    q: "Can I use this PCC for a severity rating?",
    a: "Not from a single word. Severity bands for PCC were set on samples of connected speech, so score a full sample before comparing to them. A single-word PCC is still useful for tracking one target across sessions.",
  },
  {
    q: "Which sounds does it treat as the same?",
    a: "By default, the tap ɾ and the trill r, i and the glide j, and u and the glide w count as matches, since Tagalog speakers use them interchangeably. Stress marks and syllable breaks are ignored.",
  },
  {
    q: "How are the phonological processes suggested?",
    a: "From the change in speech features between the target and produced sound: for example a fricative produced as a stop suggests stopping, and a final consonant left out suggests final consonant deletion. They're suggestions to check, not a diagnosis.",
  },
];

export default function PccCalculatorPage() {
  return (
    <ToolPage
      tool={tool}
      lede="Enter the target IPA and what your patient said. The calculator lines them up sound by sound, counts the consonants correct, and labels every substitution, omission, distortion and addition, with the phonological process it suggests."
      faq={FAQ}
      about={
        <>
          <h2>How PCC is calculated</h2>
          <p>PCC = consonants produced correctly ÷ consonants in the target × 100.</p>
          <p>
            Only the target&apos;s consonants count, so vowel errors and added sounds don&apos;t lower PCC. They do show up in the
            other two scores: PER, the phone error rate (substitutions, omissions and additions per target sound), and FER, the
            feature error rate, which counts near misses (like s for z) as smaller errors than far ones (like s for k).
          </p>

          <h2>How the sounds are lined up</h2>
          <ul>
            <li>Both transcriptions are split into sounds, keeping affricates like t͡ʃ and any diacritics together.</li>
            <li>
              The two are aligned so that similar sounds pair up. Each sound is described by its phonological features (from
              panphon, an open feature table), and a substitution costs as much as the features that differ.
            </li>
            <li>
              Each pair is then labelled with SODA: correct, <strong>s</strong>ubstitution (a different sound),{" "}
              <strong>o</strong>mission (left out), <strong>d</strong>istortion (the same sound with a different diacritic,
              like a breathy ɡ̤ for ɡ) or <strong>a</strong>ddition (an extra sound).
            </li>
          </ul>

          <h2>Tips</h2>
          <ul>
            <li>Transcribe what the patient said in narrow detail, so distortions are recorded and scored.</li>
            <li>
              Need symbols? Open the IPA keyboard under the boxes, or use the{" "}
              <Link href={toolPath("ipa-keyboard")} className="text-accent underline">full IPA keyboard</Link>.
            </li>
            <li>
              For Tagalog and Filipino targets, fill the target from the spelling, or use the{" "}
              <Link href={toolPath("tagalog-ipa")} className="text-accent underline">Tagalog to IPA converter</Link>, then add stress
              and glottal stops.
            </li>
          </ul>
        </>
      }
    >
      <PccTool />
    </ToolPage>
  );
}
