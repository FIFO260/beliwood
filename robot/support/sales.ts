// ============================================================
// robot/support/sales.ts — nájde predajné slová v HTML stránky
// ============================================================
// Web nič nepredáva (CLAUDE.md, SPEC §14). Robot pošle sem celé HTML
// stránky (vrátane RSC dát a JSON-LD) a dostane zoznam nálezov.
//  - SK: SKUTOČNÝ SALES_PATTERN z lib/salesPhrases.ts (žiadna kópia),
//  - EN / DE / PL + slovenské slová, ktoré v SALES_PATTERN chýbajú
//    („košík"): zoznam EXTRA_PHRASES nižšie.
// Pred hľadaním sa z textu vyberú LEN presné vety z privacy.intro
// v dictionaries/*.json — tie hovoria, že web NIČ nepredáva (Filip
// 2026-12-06: presný allow-list, nie vynechanie celej stránky).
//
// Vstup: HTML na stdin; argv[2] = jazyk (sk|en|de|pl)
// Výstup: JSON { hits: ["…kontext okolo nálezu…", …] }
// ============================================================

import { readFileSync } from "node:fs";
import path from "node:path";
import { SALES_PATTERN } from "../../lib/salesPhrases";

/** Predaj / ponuka mimo SALES_PATTERN — celé slová, bez bežných slov ako „order" (in order to). */
export const EXTRA_PHRASES = new RegExp(
  [
    // SK (SALES_PATTERN ich nemá — filtruje texty diel, nie UI)
    "košík\\w*",
    // EN
    "\\bprices?\\b", "\\bpriced\\b", "\\bbuy\\b", "\\bpurchase\\w*", "\\bcart\\b", "\\bbasket\\b", "\\bcheckout\\b",
    "\\border (?:now|form)\\b", "\\bplace an order\\b", "\\bin stock\\b", "\\bmade to order\\b", "\\bcustom[- ]made\\b",
    "\\bfor sale\\b", "\\bshipping\\b", "\\bquote\\b",
    // DE
    "\\bpreis\\w*", "\\bkaufen\\b", "\\bwarenkorb\\b", "\\bbestell\\w*", "\\bauf lager\\b", "\\bmaßgefertigt\\w*",
    "\\bnach maß\\b", "\\bangebot\\w*", "\\bversand\\w*", "\\bverkauf\\w*",
    // PL
    "\\bcen(?:a|y|ie|ę|ą|nik)\\b", "\\bkoszyk\\w*", "\\bkup(?:ić|uj)\\b", "\\bzam[óo]w\\w*", "\\bna zam[óo]wienie\\b",
    "\\bw magazynie\\b", "\\bna wymiar\\b", "\\bsprzeda\\w*", "\\bwysyłk\\w*", "\\boferta?\\b",
    // mena v ľubovoľnom jazyku
    "\\bEUR\\b", "€",
  ].join("|"),
  "iu",
);

const DICT_DIR = path.resolve(__dirname, "../../dictionaries");

/** Presné vety, ktoré smú obsahovať slovo „predáva / objednávky" — vyhlásenie, že web nepredáva. */
export function allowedSentences(lang: string): string[] {
  const dict = JSON.parse(readFileSync(path.join(DICT_DIR, `${lang}.json`), "utf8"));
  const intro: string = dict?.privacy?.intro ?? "";
  // jednotlivé vety vyhlásenia (presný text, nič iné)
  return intro.split(/(?<=[.!?])\s+/).filter((s) => SALES_PATTERN.test(s) || EXTRA_PHRASES.test(s));
}

/** HTML entity, ktoré Next / React používa v texte (aby sa vety dali nájsť presne). */
const decode = (html: string) =>
  html.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");

export function findSales(html: string, lang: string): string[] {
  let text = decode(html);
  for (const sentence of allowedSentences(lang)) {
    // vyhlásenie sa v HTML objaví viackrát (viditeľný text + RSC dáta) — odstrániť všetky výskyty
    text = text.split(sentence).join(" ");
  }
  const hits: string[] = [];
  const all = new RegExp(`${SALES_PATTERN.source}|${EXTRA_PHRASES.source}`, "giu");
  for (const m of text.matchAll(all)) {
    const at = m.index ?? 0;
    hits.push(text.slice(Math.max(0, at - 50), at + m[0].length + 50).replace(/\s+/g, " "));
    if (hits.length >= 10) break;
  }
  return hits;
}

// spustené ako skript (nie import z testu)
if (process.argv[1]?.endsWith("sales.ts")) {
  const lang = process.argv[2] ?? "sk";
  const html = readFileSync(0, "utf8");
  console.log(JSON.stringify({ hits: findSales(html, lang) }));
}
