// ============================================================
// app/robots.ts — /robots.txt (SPEC §9)
// ============================================================
// Vyhľadávače smú prechádzať celý verejný web; admin a API nie.
// (Admin je aj tak za prihlásením — toto len šetrí ich čas.)
// Odkaz na mapu stránky (/sitemap.xml) im povie, čo všetko tu je.
// ============================================================

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
