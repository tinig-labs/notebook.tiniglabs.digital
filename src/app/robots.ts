import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-static";

// Public pages are open to crawlers. The app, its API, admin and sign-in carry no public content
// (and also send noindex), so crawlers needn't spend time there.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/api/", "/admin", "/sign-in"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
