"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard } from "lucide-react";
import { Button } from "@/components/ui";
import { IpaKeyboard } from "@/components/ipa-keyboard/ipa-keyboard";
import { MiniTile } from "@/components/review-guide";
import { compare, pct, PROCESSES, type ErrorType } from "@/lib/ipa/compare";
import { suggestTagalogIpa } from "@/lib/ipa/g2p-tl";

const TYPE_NAME: Record<ErrorType, string> = { C: "Correct", S: "Substitution", O: "Omission", D: "Distortion", A: "Addition" };
type Which = "target" | "produced";

const field =
  "ipa h-14 w-full rounded-panel bg-card px-4 text-2xl ring-1 ring-inset ring-[var(--abo)]/75 placeholder:font-sans placeholder:text-base placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent";

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-panel bg-card px-4 py-3">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      <dd className="mt-1 text-xs leading-snug text-muted">{hint}</dd>
    </div>
  );
}

export function PccTool() {
  const [target, setTarget] = useState("saɡiŋ");
  const [produced, setProduced] = useState("taɡi");
  const [spelling, setSpelling] = useState("");
  const [active, setActive] = useState<Which>("produced");
  const [keyboard, setKeyboard] = useState(false);
  const refs = { target: useRef<HTMLInputElement>(null), produced: useRef<HTMLInputElement>(null) };

  // Links from the Tagalog converter carry ?target=…; anything else in the URL is ignored.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("target");
    if (t) {
      setTarget(t.slice(0, 200));
      setProduced((q.get("produced") ?? "").slice(0, 200));
    }
  }, []);

  const a = useMemo(() => compare([target], produced), [target, produced]);
  const errors = a?.ops.filter((o) => o.type !== "C") ?? [];

  const input = (which: Which, label: string, value: string, set: (v: string) => void, placeholder: string) => (
    <div>
      <label htmlFor={`pcc-${which}`} className="text-sm font-semibold text-muted">
        {label}
      </label>
      <input
        id={`pcc-${which}`}
        ref={refs[which]}
        value={value}
        onChange={(e) => set(e.target.value)}
        onFocus={() => setActive(which)}
        spellCheck={false}
        autoComplete="off"
        placeholder={placeholder}
        className={`mt-2 ${field}`}
      />
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="rounded-card bg-surface p-4 sm:p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            {input("target", "Target IPA (what the word should sound like)", target, setTarget, "e.g. saɡiŋ")}
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold text-accent">Fill it from Tagalog spelling</summary>
              <label htmlFor="pcc-spelling" className="sr-only">
                Tagalog spelling
              </label>
              <input
                id="pcc-spelling"
                value={spelling}
                onChange={(e) => {
                  setSpelling(e.target.value);
                  setTarget(suggestTagalogIpa(e.target.value));
                }}
                placeholder="e.g. saging"
                className="mt-2 h-11 w-full rounded-panel bg-card px-4 text-base ring-1 ring-inset ring-[var(--abo)]/75 focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </details>
          </div>
          {input("produced", "Produced IPA (what the patient said)", produced, setProduced, "e.g. taɡi")}
        </div>
        <div className="mt-4">
          <Button type="button" variant="secondary" aria-expanded={keyboard} onClick={() => setKeyboard((k) => !k)}>
            <Keyboard size={16} aria-hidden="true" /> {keyboard ? "Hide IPA keyboard" : "IPA keyboard"}
          </Button>
        </div>
        {keyboard && (
          <div className="mt-3">
            <p className="mb-2 text-xs text-muted">Typing into: {active === "target" ? "target" : "produced"} IPA. Tap a box above to switch.</p>
            <IpaKeyboard
              value={active === "target" ? target : produced}
              onChange={active === "target" ? setTarget : setProduced}
              targetRef={refs[active]}
            />
          </div>
        )}
      </div>

      <section aria-labelledby="pcc-result" aria-live="polite" className="rounded-card bg-card p-4 ring-1 ring-inset ring-border sm:p-6">
        <h2 id="pcc-result" className="text-sm font-semibold text-muted">
          Result
        </h2>
        {!a ? (
          <p className="mt-2 text-muted">Enter both a target and what the patient produced.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2" aria-hidden="true">
              {a.ops.map((o) => (
                <MiniTile key={o.key} t={o.t?.text ?? null} p={o.p?.text ?? null} type={o.type} />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Top: target. Bottom: produced. Coloured tiles are errors, lettered S, O, D or A.</p>

            <dl className="mt-6 grid gap-2 sm:grid-cols-3">
              <Metric
                label="PCC"
                value={pct(a.metrics.pcc)}
                hint={
                  a.metrics.pcc === null
                    ? "The target has no consonants"
                    : `${Math.round(a.metrics.pcc * a.metrics.targetConsonants)} of ${a.metrics.targetConsonants} target consonants correct`
                }
              />
              <Metric label="PER" value={pct(a.metrics.per)} hint="Substitutions, omissions and additions per target sound" />
              <Metric label="FER" value={pct(a.metrics.fer)} hint="How far off the sounds were, by speech features" />
            </dl>

            <h3 className="mt-6 font-semibold">{errors.length ? `${errors.length} ${errors.length === 1 ? "error" : "errors"}` : "No errors"}</h3>
            {errors.length > 0 && (
              <ul className="mt-2 space-y-2">
                {errors.map((o) => (
                  <li key={o.key} className="flex flex-wrap items-baseline gap-x-2 rounded-panel bg-surface/60 px-4 py-2.5">
                    <span className="font-semibold">{TYPE_NAME[o.type]}</span>
                    <span className="ipa text-lg">
                      {o.type === "O" ? `/${o.t?.text}/ left out` : o.type === "A" ? `[${o.p?.text}] added` : `/${o.t?.text}/ → [${o.p?.text}]`}
                    </span>
                    {o.suggested.length > 0 && <span className="text-sm text-muted">Possible: {o.suggested.map((s) => PROCESSES[s]).join(", ")}</span>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
