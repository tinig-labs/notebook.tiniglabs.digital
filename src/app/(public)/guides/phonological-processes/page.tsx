import type { Metadata } from "next";
import Link from "next/link";
import { GuideShell } from "@/components/guides/guide-shell";
import { MiniTile } from "@/components/review-guide";
import { SITE_URL } from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";
import { PROCESS_GUIDES, type ProcessGuide } from "@/lib/guides/processes";
import { SOUND_LISTS } from "@/lib/guides/tagalog-words";
import { compare } from "@/lib/ipa/compare";
import { toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const guide = GUIDES.find((g) => g.slug === "phonological-processes")!;
const BASE = guidePath(guide.slug);

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: `${SITE_URL}${BASE}` },
};

const GROUPS: { id: ProcessGuide["group"]; intro: string }[] = [
  { id: "Substitution", intro: "One sound is replaced by another, in a predictable way." },
  { id: "Syllable structure", intro: "Sounds are left out, which changes the shape of the syllable or word." },
  { id: "Other", intro: "" },
];

const anchor = (p: ProcessGuide) => p.id;

/** The example, aligned sound by sound with the same code the notebook uses. */
function Example({ p }: { p: ProcessGuide }) {
  const a = compare([p.example.target], p.example.produced)!;
  return (
    <div className="mt-4 rounded-panel bg-surface/60 p-4">
      <p className="text-sm text-muted">
        <span className="font-semibold text-text">{p.example.word}</span> ({p.example.gloss}):{" "}
        <span className="ipa text-base text-text">/{p.example.target}/</span> said as{" "}
        <span className="ipa text-base text-text">[{p.example.produced}]</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2" aria-hidden="true">
        {a.ops.map((o) => (
          <MiniTile key={o.key} t={o.t?.text ?? null} p={o.p?.text ?? null} type={o.type} />
        ))}
      </div>
      <Link
        href={`${toolPath("pcc-calculator")}?target=${encodeURIComponent(p.example.target)}&produced=${encodeURIComponent(p.example.produced)}`}
        className="mt-3 inline-block text-sm font-semibold text-accent hover:underline"
      >
        Open in the PCC calculator
      </Link>
    </div>
  );
}

export default function ProcessesPage() {
  return (
    <GuideShell
      path={BASE}
      title={guide.name}
      headline={guide.title}
      description={guide.description}
      lede="Phonological processes are patterns in a child's speech errors: whole groups of sounds simplified the same way. Here is each process the notebook suggests, in plain words, with a Tagalog example aligned sound by sound."
    >
      <nav aria-labelledby="toc" className="rounded-card bg-surface p-6 sm:p-8">
        <h2 id="toc" className="font-semibold">
          On this page
        </h2>
        <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {PROCESS_GUIDES.map((p) => (
            <li key={p.id}>
              <a href={`#${anchor(p)}`} className="text-accent hover:underline">
                {p.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 max-w-[68ch] leading-relaxed text-text/85">
        <p className="mt-6">
          In the examples, the top of each tile is the target sound and the bottom is what was said. Errors are lettered: S for
          substitution, O for omission, D for distortion and A for addition.
        </p>
        <p className="mt-4">
          A single error isn&apos;t a process. Look for the same pattern across several words and sounds before calling it one, and
          weigh it against the child&apos;s age and the language or languages they speak.
        </p>
      </div>

      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`group-${g.id}`} className="mt-14 max-w-[68ch]">
          <h2 id={`group-${g.id}`} className="text-2xl font-semibold tracking-tight">
            {g.id === "Other" ? "Vowels" : `${g.id} processes`}
          </h2>
          {g.intro && <p className="mt-2 leading-relaxed text-muted">{g.intro}</p>}
          {PROCESS_GUIDES.filter((p) => p.group === g.id).map((p) => (
            <section key={p.id} id={anchor(p)} aria-labelledby={`h-${p.id}`} className="mt-10 scroll-mt-6">
              <h3 id={`h-${p.id}`} className="text-xl font-semibold">
                {p.name}
              </h3>
              <p className="mt-2 leading-relaxed text-text/85">{p.what}</p>
              <Example p={p} />
            </section>
          ))}
        </section>
      ))}

      <div className="mt-14 max-w-[68ch] leading-relaxed text-text/85">
        <h2 className="text-2xl font-semibold tracking-tight">Finding processes in your own transcriptions</h2>
        <p className="mt-4">
          Type a target and what your patient said into the <Link href={toolPath("pcc-calculator")} className="text-accent underline">PCC calculator</Link>
          . It lines them up and suggests a process for each error from the change in speech features. For targets, the{" "}
          <Link href={guidePath("tagalog-articulation-words")} className="text-accent underline">Tagalog word lists</Link> have words for{" "}
          {SOUND_LISTS.length} sounds by position.
        </p>
      </div>
    </GuideShell>
  );
}
