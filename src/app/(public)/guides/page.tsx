import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";

export const dynamic = "force-static";

const DESCRIPTION =
  "Free guides for speech-language pathologists: Tagalog articulation word lists by sound and position, and phonological processes with Tagalog examples.";

export const metadata: Metadata = {
  title: "Speech therapy guides for SLPs",
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/guides` },
};

export default function GuidesPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/guides#page`,
          name: "Guides for SLPs",
          url: `${SITE_URL}/guides`,
          description: DESCRIPTION,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: GUIDES.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${SITE_URL}${guidePath(g.slug)}` })),
          },
        }}
      />
      <h1 className="text-[clamp(2.25rem,10vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[3.25rem]">Guides for SLPs</h1>
      <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-muted">
        Practical references for speech sound work in Tagalog and Filipino, free to use in your sessions.
      </p>
      <ul className="mt-10 grid gap-3 pb-20 sm:pb-28 md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={guidePath(g.slug)}
              className="flex h-full flex-col rounded-card bg-surface p-6 hover:ring-1 hover:ring-inset hover:ring-accent/40 sm:p-8"
            >
              <h2 className="text-xl font-semibold tracking-tight">{g.name}</h2>
              <p className="mt-2 flex-1 leading-relaxed text-muted">{g.summary}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent">
                Read <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
