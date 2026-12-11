import { ChevronDown } from "lucide-react";
import type { QA } from "./json-ld";

/** Questions that open and close. Pair with faqPageLd so search engines can read them too. */
export function Faq({ id, title = "Questions", items }: { id: string; title?: string; items: QA[] }) {
  return (
    <section aria-labelledby={id} className="pb-20 sm:pb-28">
      <h2 id={id} className="text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
        {title}
      </h2>
      <div className="mt-8 grid gap-3">
        {items.map(({ q, a }) => (
          <details key={q} className="group rounded-card bg-surface px-6 py-5 sm:px-8">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-accent transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 max-w-[70ch] leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
