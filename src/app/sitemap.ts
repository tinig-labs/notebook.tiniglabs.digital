import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { TOOLS, toolPath } from "@/lib/tools";
import { GUIDES, guidePath } from "@/lib/guides";
import { SOUND_LISTS } from "@/lib/guides/tagalog-words";

export const dynamic = "force-static";

// Every public, indexable page. Add new public pages here; keep /app, /admin and /sign-in out.
const PAGES: { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number }[] = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/tools", changeFrequency: "monthly", priority: 0.8 },
  ...TOOLS.map((t) => ({ path: toolPath(t.slug), changeFrequency: "monthly" as const, priority: 0.8 })),
  { path: "/guides", changeFrequency: "monthly", priority: 0.7 },
  ...GUIDES.map((g) => ({ path: guidePath(g.slug), changeFrequency: "monthly" as const, priority: 0.7 })),
  ...SOUND_LISTS.map((l) => ({ path: `${guidePath("tagalog-articulation-words")}/${l.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/brand", changeFrequency: "yearly", priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, changeFrequency, priority }) => ({ url: `${SITE_URL}${path}`, changeFrequency, priority }));
}
