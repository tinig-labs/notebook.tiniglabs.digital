"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { looksTagalog, suggestTagalogIpa } from "@/lib/ipa/g2p-tl";
import { toolPath } from "@/lib/tools";
import { CopyButton } from "./copy-button";

export function TagalogIpaTool() {
  const [text, setText] = useState("Magandang umaga po");
  const ipa = suggestTagalogIpa(text);
  const english = !!text.trim() && !looksTagalog(text);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="rounded-card bg-surface p-4 sm:p-6">
        <label htmlFor="tl-text" className="text-sm font-semibold text-muted">
          Tagalog or Filipino spelling
        </label>
        <textarea
          id="tl-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          spellCheck={false}
          autoComplete="off"
          className="mt-2 w-full resize-y rounded-panel bg-card px-4 py-3 text-xl leading-relaxed ring-1 ring-inset ring-[var(--abo)]/75 focus:outline-none focus:ring-2 focus:ring-accent"
        />
        {english && (
          <p className="mt-2 flex items-start gap-2 text-sm text-[var(--soda-s-ink)]">
            <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            This has English-looking spellings (like th, sh or ee). The rules are for Tagalog spelling, so check the result.
          </p>
        )}
      </div>

      <div className="flex flex-col rounded-card bg-card p-4 ring-1 ring-inset ring-border sm:p-6">
        <p className="text-sm font-semibold text-muted" id="tl-out-label">
          Broad IPA
        </p>
        <output aria-labelledby="tl-out-label" aria-live="polite" className="ipa mt-2 block min-h-12 break-words text-3xl leading-snug text-accent">
          {ipa ? `/${ipa}/` : ""}
        </output>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <CopyButton text={ipa} label="Copy IPA" />
          {ipa && (
            <Link
              href={`${toolPath("pcc-calculator")}?target=${encodeURIComponent(ipa)}`}
              className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-accent hover:bg-surface"
            >
              Score a production against it <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
