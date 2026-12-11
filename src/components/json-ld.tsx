/** Structured data for search engines. Escaping < keeps the payload from closing the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export type QA = { q: string; a: string };

export const faqPageLd = (id: string, faq: QA[]) => ({
  "@type": "FAQPage",
  "@id": id,
  mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});
