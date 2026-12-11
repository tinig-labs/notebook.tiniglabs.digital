"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import { IpaKeyboard } from "@/components/ipa-keyboard/ipa-keyboard";
import { CopyButton } from "./copy-button";

export function IpaKeyboardTool() {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="space-y-3">
      <label htmlFor="ipa-text" className="sr-only">
        Your transcription
      </label>
      <textarea
        id="ipa-text"
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        spellCheck={false}
        autoComplete="off"
        placeholder="Tap the symbols below, or type here"
        className="ipa w-full resize-y rounded-panel bg-card px-4 py-3 text-2xl leading-relaxed ring-1 ring-inset ring-[var(--abo)]/75 placeholder:font-sans placeholder:text-base placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
      />
      <IpaKeyboard value={text} onChange={setText} targetRef={ref} />
      <div className="flex flex-wrap gap-2">
        <CopyButton text={text} />
        <Button type="button" variant="ghost" disabled={!text} onClick={() => setText("")}>
          Clear
        </Button>
      </div>
    </div>
  );
}
