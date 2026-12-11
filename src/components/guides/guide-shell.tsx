import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { NotebookCta } from "@/components/notebook-cta";
import { MAIN_SITE_URL, SITE_URL } from "@/lib/constants";
import { GUIDES_UPDATED } from "@/lib/guides";
import { TOOLS, toolPath } from "@/lib/tools";

type Crumb = { name: string; path: string };

/**
 * Shell for a guide: breadcrumb, title, lede, the content, then a pointer to the notebook and the
 * free tools, with Article and BreadcrumbList structured data. `crumbs` are the pages above this
 * one, after Guides.
 */
export function GuideShell({
  path,
  title,
  headline,
  description,
  lede,
  crumbs = [],
  children,
}: {
  path: string;
  title: string; // shown as the h1
  headline?: string; // for structured data, when it differs from the h1
  description: string;
  lede: ReactNode;
  crumbs?: Crumb[];
  children: ReactNode;
}) {
  const url = `${SITE_URL}${path}`;
  const trail: Crumb[] = [{ name: "Guides", path: "/guides" }, ...crumbs, { name: title, path }];
  const org = { "@type": "Organization", "@id": `${MAIN_SITE_URL}/#organization`, name: "tinig labs", url: MAIN_SITE_URL };
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              "@id": `${url}#article`,
              headline: headline ?? title,
              description,
              url,
              inLanguage: "en-PH",
              datePublished: GUIDES_UPDATED,
              dateModified: GUIDES_UPDATED,
              author: org,
              publisher: org,
              isAccessibleForFree: true,
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.path}` })),
            },
          ],
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          {trail.slice(0, -1).map((c) => (
            <li key={c.path} className="flex items-center gap-1.5">
              <Link href={c.path} className="hover:text-accent">
                {c.name}
              </Link>
              <span aria-hidden="true">/</span>
            </li>
          ))}
          <li aria-current="page" className="text-text">
            {title}
          </li>
        </ol>
      </nav>

      <h1 className="mt-4 text-[clamp(2.25rem,10vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[3.25rem]">{title}</h1>
      <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">{lede}</p>

      <div className="mt-10 pb-20 sm:pb-28">{children}</div>

      <section aria-labelledby="notebook-cta" className="pb-20 sm:pb-28">
        <NotebookCta />
        <h2 className="mt-14 text-xl font-semibold tracking-tight">Free tools</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.slug}>
              <Link href={toolPath(t.slug)} className="block h-full rounded-card bg-surface p-6 hover:ring-1 hover:ring-inset hover:ring-accent/40">
                <span className="font-semibold">{t.name}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{t.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
