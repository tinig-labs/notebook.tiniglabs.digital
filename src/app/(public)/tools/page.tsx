import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath } from "@/lib/tools";

export const dynamic = "force-static";

const DESCRIPTION =
  "Free tools for speech-language pathologists: an online IPA keyboard, a Tagalog to IPA converter and a PCC calculator. No account needed.";

export const metadata: Metadata = {
  title: "Free IPA and speech therapy tools for SLPs",
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/tools` },
};

export default function ToolsPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/tools#page`,
          name: "Free tools for SLPs",
          url: `${SITE_URL}/tools`,
          description: DESCRIPTION,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${SITE_URL}${toolPath(t.slug)}` })),
          },
        }}
      />
      <h1 className="text-[clamp(2.25rem,10vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[3.25rem]">Free tools for SLPs</h1>
      <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-muted">
        Small tools for transcribing and scoring speech. No account needed, and they run in your browser, so nothing you type
        is sent anywhere.
      </p>
      <ul className="mt-10 grid gap-3 pb-20 sm:pb-28 md:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.slug}>
            <Link
              href={toolPath(t.slug)}
              className="flex h-full flex-col rounded-card bg-surface p-6 hover:ring-1 hover:ring-inset hover:ring-accent/40 sm:p-8"
            >
              <h2 className="text-xl font-semibold tracking-tight">{t.name}</h2>
              <p className="mt-2 flex-1 leading-relaxed text-muted">{t.summary}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent">
                Open <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
