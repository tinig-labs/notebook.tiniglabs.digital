import Link from "next/link";
import type { Word } from "@/lib/guides/tagalog-words";
import { toolPath } from "@/lib/tools";

/** One position's words: spelling, IPA, meaning, and a link to score a production of it. */
export function WordTable({ words, caption }: { words: Word[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-[0.9375rem]">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-sm text-muted">
          <tr className="border-b border-border">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Word
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold">
              IPA
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold">
              English
            </th>
            <th scope="col" className="py-2 font-semibold">
              <span className="sr-only">Score</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {words.map((x) => (
            <tr key={x.word} className="border-b border-border/60">
              <td className="py-2.5 pr-4 text-lg font-semibold">{x.word}</td>
              <td className="ipa py-2.5 pr-4 text-lg text-accent">/{x.ipa}/</td>
              <td className="py-2.5 pr-4 text-muted">{x.gloss}</td>
              <td className="py-2.5 text-right">
                <Link
                  href={`${toolPath("pcc-calculator")}?target=${encodeURIComponent(x.ipa)}`}
                  className="whitespace-nowrap text-sm font-semibold text-accent hover:underline"
                  aria-label={`Score a production of ${x.word}`}
                >
                  Score it
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
