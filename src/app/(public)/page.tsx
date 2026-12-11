import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, AudioLines, ChevronDown, Download, Mic, RefreshCw, ShieldCheck, Tags, WifiOff } from "lucide-react";
import { HeroActions } from "@/components/session-links";
import { NotebookMark } from "@/components/brand";
import { MAIN_SITE_URL, SITE_DESCRIPTION, SITE_URL } from "@/lib/constants";

const TITLE = "Speech therapy recording app for SLPs · tinig labs notebook";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  alternates: { canonical: SITE_URL },
};

const STEPS = [
  "Enter your email. We send a 6-digit code, no password.",
  "Set up your notebook and save your recovery key.",
  "Add a patient and record your first drill.",
];

const FEATURES = [
  { icon: Mic, title: "Record in a tap", text: "Clean, unprocessed audio for every articulation drill." },
  { icon: Tags, title: "Label and compare", text: "Tag targets and sessions. Hear progress side by side." },
  { icon: AudioLines, title: "IPA transcription", text: "Draft IPA, checked sound by sound for errors and phonological processes, with PCC." },
  { icon: WifiOff, title: "Works offline", text: "Record anywhere. It syncs when you're back online." },
  { icon: RefreshCw, title: "Every device", text: "Android, iPhone, iPad and computer, always in sync." },
  { icon: ShieldCheck, title: "End-to-end encrypted", text: "Only your devices hold the key. Not even we can open your notebook." },
  { icon: Download, title: "Yours to keep", text: "Export audio and notes any time." },
];

// Every answer must stay true to the app, the Terms and the Privacy notice.
const FAQ = [
  {
    q: "Who is the notebook for?",
    a: "Practising speech-language pathologists (SLPs), also called speech therapists. Anyone can sign up with an email address.",
  },
  {
    q: "How much does it cost?",
    a: "It's free while in beta.",
  },
  {
    q: "How does the IPA transcription work?",
    a: "When you ask, a phoneme model drafts the IPA of a recording. The notebook lines it up against the target's ideal IPA sound by sound, marks each error as a substitution, omission, distortion or addition, and suggests the phonological process. You correct the IPA in place, and each target's percent consonants correct (PCC) is tracked over time.",
  },
  {
    q: "Does it support Tagalog and Filipino words?",
    a: "Yes. Your target words and sentences are your own. For Tagalog and Filipino targets, the notebook suggests the ideal IPA from the spelling, and you confirm or edit it.",
  },
  {
    q: "Does it work offline, and on which devices?",
    a: "It installs as an app on Android, iPhone, iPad and computers. You can record without a connection, and it syncs across your devices when you're back online.",
  },
  {
    q: "Is my patients' data private?",
    a: "Patient data is end-to-end encrypted: it's encrypted on your device with a key only your own devices hold, so not even we can open it. You stay the personal information controller under the Data Privacy Act of 2012, and you can export your audio and notes at any time.",
  },
];

// Structured data for search engines: who makes the notebook, what it is, and the FAQ below.
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${MAIN_SITE_URL}/#organization`,
      name: "tinig labs",
      url: MAIN_SITE_URL,
      logo: `${SITE_URL}/brand/tinig-labs-app-icon-512.png`,
      sameAs: ["https://github.com/tinig-labs"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "tinig labs notebook",
      url: SITE_URL,
      inLanguage: "en-PH",
      publisher: { "@id": `${MAIN_SITE_URL}/#organization` },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: "tinig labs notebook",
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "HealthApplication",
      operatingSystem: "Android, iOS, iPadOS, Windows, macOS, Linux",
      browserRequirements: "Requires a modern web browser. Installable as an app.",
      audience: { "@type": "Audience", audienceType: "Speech-language pathologists" },
      featureList: FEATURES.map((f) => f.title),
      offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
      image: `${SITE_URL}/opengraph-image.png`,
      publisher: { "@id": `${MAIN_SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // Built from constants above; escaping < keeps the payload from closing the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />
      <section className="grid gap-12 pb-20 sm:pb-28 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-sm font-semibold text-accent">
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            Open beta for SLPs
          </p>
          <h1 className="mt-6 max-w-[14ch] text-[clamp(2.5rem,11vw,3rem)] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[4.5rem]">
            Your patients&apos; voices, organised.
          </h1>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-muted">
            A speech therapy recording notebook for speech-language pathologists. Record, label, transcribe and track
            progress.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <HeroActions />
          </div>
        </div>
        <div className="rounded-card bg-surface p-3" aria-hidden="true">
          <div className="rounded-panel bg-card p-6 ring-1 ring-inset ring-border sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-accent text-white">
                <Mic size={20} />
              </span>
              <div>
                <p className="font-semibold">J. D. · /s/ initial</p>
                <p className="text-sm text-muted">Week 6 · 0:08</p>
              </div>
            </div>
            <p className="ipa mt-6 text-[2.5rem] leading-tight tracking-wide text-accent sm:text-[3.25rem]">saˈgiŋ</p>
            <div className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
              {["Baseline", "Week 3", "Week 6"].map((t, i) => (
                <span key={t} className={`rounded-full px-3.5 py-1.5 ${i === 2 ? "bg-accent text-white" : "bg-surface text-accent"}`}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-4 rounded-panel bg-accent px-6 py-4 text-[var(--gatas)] sm:px-8">
            <span className="text-sm font-semibold">PCC</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--tinta)]/35">
              <span className="block h-full w-[78%] rounded-full bg-dahon" />
            </span>
            <span className="text-sm font-semibold tabular-nums">78%</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="features" className="pb-20 sm:pb-28">
        <h2 id="features" className="text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
          Built for speech therapy sessions
        </h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-card bg-surface p-6 sm:p-8">
              <span className="flex size-11 items-center justify-center rounded-full bg-card text-accent">
                <Icon size={20} aria-hidden="true" />
              </span>
              <p className="mt-4 font-semibold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq" className="pb-20 sm:pb-28">
        <h2 id="faq" className="text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
          Questions
        </h2>
        <div className="mt-8 grid gap-3">
          {FAQ.map(({ q, a }) => (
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

      <section id="join" aria-labelledby="join-title" className="on-dark scroll-mt-6 rounded-card bg-accent p-3 sm:p-4">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div className="px-3 pt-5 text-[var(--gatas)] sm:px-6 sm:pt-8 lg:pb-8">
            <NotebookMark size={48} on="dark" />
            <h2 id="join-title" className="mt-6 text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.75rem]">
              Join the beta
            </h2>
            <p className="mt-4 max-w-[36ch] text-lg leading-relaxed text-[var(--mint)]">For practising SLPs. Free while in beta.</p>
            <span className="mt-6 block h-1 w-12 rounded-full bg-dahon" aria-hidden="true" />
          </div>
          <div className="rounded-panel bg-card p-6 text-text sm:p-10 on-light">
            <ol className="space-y-4">
              {STEPS.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-semibold text-accent">
                    {i + 1}
                  </span>
                  <span className="pt-1 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
            <Link
              href="/sign-in"
              className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-accent px-7 text-base font-semibold text-white hover:bg-accent-hover active:translate-y-px"
            >
              Get started free <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
