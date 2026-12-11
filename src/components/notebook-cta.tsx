import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** The pointer from free tools and guides to the notebook itself. */
export function NotebookCta({ id = "notebook-cta", title = "Track it over time in the notebook" }: { id?: string; title?: string }) {
  return (
    <div className="on-dark rounded-card bg-accent p-6 text-[var(--gatas)] sm:p-10">
      <h2 id={id} className="text-[1.75rem] font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
        {title}
      </h2>
      <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[var(--mint)]">
        Record your patients&apos; drills, get a draft IPA for each recording, and follow each target&apos;s PCC across sessions. Free
        while in beta, end-to-end encrypted.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-[var(--gatas)] px-7 text-base font-semibold text-accent hover:bg-[var(--mint)] active:translate-y-px"
      >
        See the notebook <ArrowRight size={20} aria-hidden="true" />
      </Link>
    </div>
  );
}
