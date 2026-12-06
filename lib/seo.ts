// ============================================================
// lib/seo.ts — metadáta stránok pre vyhľadávače (SPEC §9)
// ============================================================
// Každá stránka má v každom jazyku vlastný <title> a description
// (texty v dictionaries/*.json → meta.*), odkazy na ostatné jazykové
// verzie (hreflang) a údaje pre zdieľanie (Open Graph).
//
// MENO AUTORA (lib/author.ts): sem sa meno nedostane — kým nie je
// potvrdený súhlas, nesmie byť v titulkoch ani popisoch (Filip
// 2026-12-01). Texty meta.* ho preto neobsahujú.
//
// Adresa webu: NEXT_PUBLIC_SITE_URL (ak ju Filip nastaví vo Vercel),
// inak https://beliwood.sk. Z nej sa skladajú úplné adresy (canonical,
// og:url, sitemap) — vyhľadávače chcú úplné, nie relatívne adresy.
// ============================================================

import type { Metadata } from "next";
import { locales, type Locale } from "./i18n-config";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://beliwood.sk").replace(/\/$/, "");
export const SITE_NAME = "BeliWood";

const OG_LOCALE: Record<Locale, string> = { sk: "sk_SK", en: "en_GB", de: "de_DE", pl: "pl_PL" };

/** Odkazy na všetky jazykové verzie tej istej stránky (+ x-default = sk). */
export function languageAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of locales) out[l] = `/${l}${path}`;
  out["x-default"] = `/sk${path}`;
  return out;
}

/**
 * Metadáta jednej stránky.
 * @param path cesta BEZ jazyka, napr. "" (domov), "/portfolio", "/portfolio/12"
 */
export function pageMetadata({
  lang,
  path,
  title,
  description,
  image,
  fullTitle = false,
}: {
  lang: Locale;
  path: string;
  title: string;
  description: string;
  /** fotka pre zdieľanie (detail diela, druh dreva) */
  image?: string | null;
  /** true = titulok bez „ — BeliWood" (domov ho už obsahuje) */
  fullTitle?: boolean;
}): Metadata {
  const t = fullTitle ? title : `${title} — ${SITE_NAME}`;
  return {
    title: t,
    description,
    alternates: { canonical: `/${lang}${path}`, languages: languageAlternates(path) },
    openGraph: {
      title: t,
      description,
      url: `/${lang}${path}`,
      siteName: SITE_NAME,
      locale: OG_LOCALE[lang],
      type: "website",
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

/** Skrátenie popisu na ~155 znakov po celé slovo (pre meta description). */
export function clip(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", max - 1))}…`;
}

/**
 * JSON-LD (štruktúrované dáta) ako text pre <script type="application/ld+json">.
 * „<" sa zakóduje, aby text z databázy nemohol ukončiť <script> značku.
 */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
