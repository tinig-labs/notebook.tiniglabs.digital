import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Faq } from "@/components/faq";
import { faqPageLd, JsonLd, type QA } from "@/components/json-ld";
import { MAIN_SITE_URL, SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath, type Tool } from "@/lib/tools";

/**
 * Shell for a free tool page: breadcrumb, title, the tool itself, an explainer, questions, a
 * pointer to the notebook and the other tools, plus structured data for all of it.
 */
export function ToolPage({ tool, lede, children, about, faq }: { tool: Tool; lede: ReactNode; children: ReactNode; about: ReactNode; faq: QA[] }) {
  const url = `${SITE_URL}${toolPath(tool.slug)}`;
  const others = TOOLS.filter((t) => t.slug !== tool.slug);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              "@id": `${url}#app`,
              name: tool.name,
              url,
              description: tool.description,
              applicationCategory: "EducationalApplication",
              operatingSystem: "Any",
              browserRequirements: "Requires a modern web browser.",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
              publisher: { "@id": `${MAIN_SITE_URL}/#organization`, "@type": "Organization", name: "tinig labs", url: MAIN_SITE_URL },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Notebook", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Free tools", item: `${SITE_URL}/tools` },
                { "@type": "ListItem", position: 3, name: tool.name, item: url },
              ],
            },
            faqPageLd(`${url}#faq`, faq),
          ],
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/tools" className="hover:text-accent">
              Free tools
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-text">
            {tool.name}
          </li>
        </ol>
      </nav>

      <h1 className="mt-4 text-[clamp(2.25rem,10vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[3.25rem]">{tool.name}</h1>
      <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">{lede}</p>
      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-sm font-semibold text-accent">
        <ShieldCheck size={16} aria-hidden="true" />
        Runs in your browser. Nothing you type is sent anywhere.
      </p>

      <div className="mt-8 pb-20 sm:pb-28">{children}</div>

      <article className="max-w-[68ch] pb-20 leading-relaxed text-text/85 sm:pb-28 [&_h2]:mt-12 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-text [&_h2:first-child]:mt-0 [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
        {about}
      </article>

      <Faq id="faq" items={faq} />

      <section aria-labelledby="more" className="pb-20 sm:pb-28">
        <div className="on-dark rounded-card bg-accent p-6 text-[var(--gatas)] sm:p-10">
          <h2 id="more" className="text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
            Track it over time in the notebook
          </h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[var(--mint)]">
            Record your patients&apos; drills, get a draft IPA for each recording, and follow each target&apos;s PCC across sessions.
            Free while in beta, end-to-end encrypted.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-[var(--gatas)] px-7 text-base font-semibold text-accent hover:bg-[var(--mint)] active:translate-y-px"
          >
            See the notebook <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </div>

        <h2 className="mt-14 text-xl font-semibold tracking-tight">More free tools</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {others.map((t) => (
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
