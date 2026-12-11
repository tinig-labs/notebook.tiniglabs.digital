import type { Metadata } from "next";
import Link from "next/link";
import { GuideShell } from "@/components/guides/guide-shell";
import { DownloadCsv } from "@/components/guides/download-csv";
import { SITE_URL } from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";
import { POSITIONS, SOUND_LISTS, soundListCsvRows } from "@/lib/guides/tagalog-words";
import { toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const guide = GUIDES.find((g) => g.slug === "tagalog-articulation-words")!;
const BASE = guidePath(guide.slug);

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: `${SITE_URL}${BASE}` },
};

// Every list in one file, without repeating the header row.
const ALL_ROWS = SOUND_LISTS.flatMap((l, i) => soundListCsvRows(l).slice(i ? 1 : 0));

export default function TagalogWordsPage() {
  return (
    <GuideShell
      path={BASE}
      title={guide.name}
      headline={guide.title}
      description={guide.description}
      lede="Common, picturable Tagalog words for articulation therapy, sorted by target sound and by where the sound falls in the word. Every word has its IPA and English meaning."
    >
      <div className="flex flex-wrap items-center gap-3">
        <DownloadCsv filename="tagalog-articulation-words.csv" rows={ALL_ROWS} label="Download every list (CSV)" />
        <p className="text-sm text-muted">Imports straight into the notebook&apos;s Library.</p>
      </div>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">Choose a sound</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {SOUND_LISTS.map((l) => {
          const n = POSITIONS.reduce((s, p) => s + l.words[p.id].length, 0);
          return (
            <li key={l.slug}>
              <Link href={`${BASE}/${l.slug}`} className="block h-full rounded-card bg-surface p-5 hover:ring-1 hover:ring-inset hover:ring-accent/40">
                <span className="ipa block text-3xl text-accent">/{l.sound}/</span>
                <span className="mt-2 block font-semibold">{l.name} sound</span>
                <span className="block text-sm text-muted">
                  {n} words · spelled {l.spelled}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <article className="mt-14 max-w-[68ch] leading-relaxed text-text/85 [&_h2]:mt-12 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-text [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
        <h2>How to use these lists</h2>
        <ul>
          <li>Start with whichever position your patient finds easiest, then move on to the others.</li>
          <li>Every word can be drawn or photographed, so the lists work for picture cards with young children.</li>
          <li>
            Download a list and import it into the notebook&apos;s Library. Each word becomes a target with its IPA, in a set for its
            sound and one for its position, with the English meaning as a note.
          </li>
          <li>
            &quot;Score it&quot; opens the <Link href={toolPath("pcc-calculator")} className="text-accent underline">PCC calculator</Link> with the
            word as the target, so you can type what your patient said.
          </li>
        </ul>

        <h2>How these lists were made</h2>
        <p>
          The IPA is a broad transcription with primary stress (ˈ). It follows the spelling, so it matches what the{" "}
          <Link href={toolPath("tagalog-ipa")} className="text-accent underline">Tagalog to IPA converter</Link> gives, plus stress. To keep
          the targets unambiguous, words that end in a glottal stop (like batà) are left out, and the glottal stop Tagalog speakers put
          before a word-initial vowel isn&apos;t written.
        </p>
        <p>
          Tagalog speakers vary, especially in stress and in e/i and o/u, so check each word against how your patient&apos;s family and
          community say it. Some sounds, like /b/ and /ɾ/, rarely end a Tagalog word, so they have no final list. Positions:{" "}
          {POSITIONS.map((p) => p.label.toLowerCase()).join(", ")}, where medial means anywhere between the first and last sound.
        </p>
      </article>
    </GuideShell>
  );
}
