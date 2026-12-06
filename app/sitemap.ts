// ============================================================
// app/sitemap.ts — /sitemap.xml (SPEC §9)
// ============================================================
// Zoznam všetkých verejných stránok vo všetkých 4 jazykoch, s odkazmi
// medzi jazykovými verziami (hreflang). Obsahuje aj detaily diel
// a druhov dreva z databázy.
// Pri výpadku DB (lib/safe.ts) sa vráti aspoň zoznam pevných stránok.
// Ukážkové diela existujú len v `next dev` — v builde sa sem nedostanú.
// ============================================================

import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n-config";
import { SITE_URL, languageAlternates } from "@/lib/seo";
import { getWorks } from "@/lib/works";
import { getSpecies } from "@/lib/species";

// Mapa sa prepočíta najviac raz za hodinu (nie pri každej návšteve robota)
export const revalidate = 3600;

const STATIC = ["", "/portfolio", "/materialy", "/o-mne", "/kontakt", "/ochrana-udajov"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ works, samples }, { list }] = await Promise.all([getWorks("Dielo", "sk"), getSpecies("sk")]);
  const paths = [
    ...STATIC,
    ...(samples ? [] : works.filter((w) => w.id !== null).map((w) => `/portfolio/${w.id}`)),
    ...list.map((s) => `/materialy/${s.key}`),
  ];

  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}${path}`,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(languageAlternates(path)).map(([k, v]) => [k, `${SITE_URL}${v}`]),
        ),
      },
    })),
  );
}
