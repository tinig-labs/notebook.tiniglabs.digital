import { describe, expect, it } from "vitest";
import { compare, PROCESSES } from "@/lib/ipa/compare";
import { segment } from "@/lib/ipa/segment";
import { suggestTagalogIpa } from "@/lib/ipa/g2p-tl";
import { SOUND_LISTS, POSITIONS } from "@/lib/guides/tagalog-words";
import { PROCESS_GUIDES } from "@/lib/guides/processes";

const noStress = (s: string) => s.replace(/[ˈˌ]/g, "");

describe("Tagalog articulation word lists", () => {
  for (const list of SOUND_LISTS)
    for (const { id } of POSITIONS)
      for (const x of list.words[id])
        it(`${list.slug} ${id}: ${x.word}`, () => {
          // The IPA matches the spelling rules (only stress is added by hand).
          expect(noStress(x.ipa)).toBe(suggestTagalogIpa(x.word));
          // And the sound really is where the list says.
          const segs = segment(x.ipa).map((s) => s.text);
          const at = segs.flatMap((s, i) => (s === list.sound ? [i] : []));
          expect(at.length).toBeGreaterThan(0);
          if (id === "initial") expect(at).toContain(0);
          if (id === "final") expect(at).toContain(segs.length - 1);
          if (id === "medial") expect(at.some((i) => i > 0 && i < segs.length - 1)).toBe(true);
        });

  it("has a unique slug per sound", () => {
    expect(new Set(SOUND_LISTS.map((l) => l.slug)).size).toBe(SOUND_LISTS.length);
  });
});

describe("phonological process guide", () => {
  it("covers every process the notebook suggests", () => {
    expect(PROCESS_GUIDES.map((p) => p.id).sort()).toEqual(Object.keys(PROCESSES).sort());
  });

  for (const p of PROCESS_GUIDES)
    it(`${p.name}: ${p.example.word}`, () => {
      expect(noStress(p.example.target)).toBe(suggestTagalogIpa(p.example.word));
      const a = compare([p.example.target], p.example.produced)!;
      const suggested = a.ops.flatMap((o) => o.suggested);
      expect(suggested).toContain(p.id);
    });
});
