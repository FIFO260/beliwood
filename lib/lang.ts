// ============================================================
// lib/lang.ts — overenie jazyka z URL (/[lang]/…)
// ============================================================
// PROBLÉM, ktorý to rieši:
// Priečinok app/[lang] zachytí AKÝKOĽVEK prvý segment URL.
// proxy.ts preskakuje cesty s bodkou (napr. /sitemap.xml,
// /robots.txt, /foo.php — myslí si, že ide o súbory), takže
// takáto adresa dorazila do app/[lang] ako lang="sitemap.xml".
// Stránky predtým neznámy jazyk potichu nahradili slovenčinou
// → vyhľadávač aj robot dostali domovskú stránku so stavom 200.
//
// RIEŠENIE:
// Neznámy jazyk = neexistujúca stránka → notFound() (stav 404).
//
// PREČO nie `export const dynamicParams = false` v layoute:
// Nastavenie segmentu v layoute platí aj pre všetky podstránky.
// /[lang]/products/[id] nemá generateStaticParams, takže by
// každý detail produktu skončil 404. Funkcia nižšie je cielená
// len na jazyk.
// ============================================================

import { notFound } from "next/navigation";
import { locales, type Locale } from "./i18n-config";

/** Typová kontrola: je reťazec jedným z podporovaných jazykov? */
export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/**
 * Vráti jazyk z URL, alebo ukončí renderovanie stavom 404.
 * notFound() vyhodí špeciálnu výnimku, ktorú Next.js zachytí
 * a vykreslí not-found stránku — preto funkcia nikdy nevráti
 * „zlý" jazyk a TypeScript vie, že výsledok je vždy Locale.
 */
export function langOrNotFound(raw: string): Locale {
  if (!isLocale(raw)) notFound();
  return raw;
}
