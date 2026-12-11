import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideShell } from "@/components/guides/guide-shell";
import { WordTable } from "@/components/guides/word-table";
import { DownloadCsv } from "@/components/guides/download-csv";
import { SITE_URL } from "@/lib/constants";
import { guidePath } from "@/lib/guides";
import { POSITIONS, SOUND_LISTS, soundLabel, soundListCsvRows } from "@/lib/guides/tagalog-words";

export const dynamicParams = false;

const BASE = guidePath("tagalog-articulation-words");
const find = (slug: string) => SOUND_LISTS.find((l) => l.slug === slug);

export function generateStaticParams() {
  return SOUND_LISTS.map((l) => ({ sound: l.slug }));
}

const PLACE = { initial: "at the start", medial: "in the middle", final: "at the end" } as const;
const and = (xs: string[]) => xs.join(", ").replace(/, ([^,]*)$/, " and $1");
const positionsOf = (l: NonNullable<ReturnType<typeof find>>) => POSITIONS.filter((p) => l.words[p.id].length);

const describe = (l: NonNullable<ReturnType<typeof find>>) =>
  `Tagalog words with the ${l.name} sound /${l.sound}/ in ${and(positionsOf(l).map((p) => p.label.toLowerCase()))} position, with IPA and English meanings, for articulation therapy. Free CSV.`;

export async function generateMetadata({ params }: PageProps<"/guides/tagalog-articulation-words/[sound]">): Promise<Metadata> {
  const l = find((await params).sound);
  if (!l) return {};
  return {
    title: `Tagalog ${soundLabel(l)} words for articulation therapy`,
    description: describe(l),
    alternates: { canonical: `${SITE_URL}${BASE}/${l.slug}` },
  };
}

export default async function SoundPage({ params }: PageProps<"/guides/tagalog-articulation-words/[sound]">) {
  const l = find((await params).sound);
  if (!l) notFound();
  const others = SOUND_LISTS.filter((x) => x.slug !== l.slug);
  const count = POSITIONS.reduce((n, p) => n + l.words[p.id].length, 0);
  return (
    <GuideShell
      path={`${BASE}/${l.slug}`}
      title={`Tagalog ${soundLabel(l)} words`}
      headline={`Tagalog ${soundLabel(l)} words for articulation therapy`}
      description={describe(l)}
      crumbs={[{ name: "Tagalog word lists", path: BASE }]}
      lede={
        <>
          {count} Tagalog words with the {l.name} sound, written <strong className="text-text">{l.spelled}</strong>,{" "}
          {and(positionsOf(l).map((p) => PLACE[p.id]))} of a word. Each has its IPA and English meaning.
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <DownloadCsv filename={`tagalog-${l.slug}-words.csv`} rows={soundListCsvRows(l)} />
        <p className="text-sm text-muted">Imports straight into the notebook&apos;s Library, with each position as its own set.</p>
      </div>
      {l.note && <p className="mt-6 max-w-[68ch] rounded-panel bg-surface px-5 py-4 leading-relaxed">{l.note}</p>}

      {positionsOf(l).map((p) => (
        <section key={p.id} aria-labelledby={`pos-${p.id}`} className="mt-12">
          <h2 id={`pos-${p.id}`} className="text-2xl font-semibold tracking-tight">
            {p.label} /{l.sound}/
          </h2>
          <div className="mt-4">
            <WordTable words={l.words[p.id]} caption={`Tagalog words with ${p.label.toLowerCase()} /${l.sound}/`} />
          </div>
        </section>
      ))}

      <p className="mt-12 max-w-[68ch] leading-relaxed text-muted">
        IPA is broad, with stress marked. Stress and vowels can vary between speakers and regions, so check each word against how your
        patient&apos;s community says it. <Link href={BASE} className="text-accent underline">How these lists were made</Link>.
      </p>

      <h2 className="mt-14 text-xl font-semibold tracking-tight">Other sounds</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {others.map((x) => (
          <li key={x.slug}>
            <Link href={`${BASE}/${x.slug}`} className="ipa flex h-11 min-w-11 items-center justify-center rounded-full bg-surface px-4 text-lg hover:text-accent">
              /{x.sound}/
            </Link>
          </li>
        ))}
      </ul>
    </GuideShell>
  );
}
