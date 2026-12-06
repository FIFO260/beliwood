// ============================================================
// lib/fonts.ts — PÍSMO webu (Uncut Sans) cez next/font/local
// ============================================================
// PREČO next/font a nie @import z Google Fonts (ako predtým):
//  - Predtým sa písma načítavali z fonts.googleapis.com. Naša CSP
//    (next.config.ts) však povoľuje písma len z vlastnej domény
//    ('self'), takže v produkcii sa NIKDY nenačítali — web bežal na
//    záložnom písme a nikto si to nevšimol.
//  - GDPR (SPEC §14): každá požiadavka na Google posiela IP adresu
//    návštevníka tretej strane. Lokálne písmo = žiadna taká požiadavka.
//  - next/font pri builde súbor skopíruje do /_next/static/media
//    s hashom v názve (dlhá cache) a vloží <link rel="preload">.
//
// PREČO je súbor v app/fonts/ a nie v public/:
//  next/font si súbor aj tak skopíruje sám. Keby ležal v public/,
//  bol by na webe dvakrát (raz pod /fonts/…, raz pod /_next/…).
//
// Licencia: SIL Open Font License 1.1 — app/fonts/uncut-sans/LICENSE.txt
// a zoznam licencií v docs/licencie.md. Autor: Kasper Nordkvist.
// Overené 2026-11-30: písmo má všetky znaky SK, PL a DE (ľ ĺ ŕ ť ď ň ô ä,
// ą ę ł ż ź ś ć ń ó, ß ü ö, aj veľké).
// ============================================================

import localFont from "next/font/local";

export const uncutSans = localFont({
  // Jeden variabilný súbor obsahuje všetky hrúbky 300–700 (os „wght")
  // aj kurzívu (os „ital") — namiesto 5 samostatných súborov.
  src: "../app/fonts/uncut-sans/UncutSans-Variable.woff2",
  weight: "300 700",
  style: "normal",
  // Názov CSS premennej; globals.css z nej robí font-sans.
  variable: "--font-uncut",
  // swap: text sa ukáže hneď záložným písmom a po načítaní sa vymení.
  // Obsah tak nikdy nečaká na písmo (dôležité pre LCP).
  display: "swap",
  // Záložné písmo (Arial) Next upraví (veľkosť, výška riadku) tak, aby
  // zaberalo rovnako miesta ako Uncut Sans → pri výmene písma sa text
  // neposunie (žiadny layout shift, CLS < 0,1).
  adjustFontFallback: "Arial",
  preload: true,
});

// ── Ozdobné písmo: Ephesis (len druhé slovo v hero, napr. „masív") ──
// Filip si ho výslovne vybral (2026-12-01) ako zámernú výnimku z
// pravidla jedného písma — ako „cotta" pri Pinterest ukážke TERRA.
// Ručne písané, ľahké a rovnomerné. Licencia SIL OFL 1.1
// (app/fonts/ephesis/OFL.txt). Overené: má všetky znaky SK, PL a DE.
// PRAVIDLO: len na jedno krátke ozdobné slovo, nikdy na text na čítanie.
export const ephesis = localFont({
  src: "../app/fonts/ephesis/Ephesis-Regular.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-ephesis",
  display: "swap",
  // slovo je v prvej obrazovke (hero) → načítať hneď, inak by sa
  // najprv ukázalo obyčajným písmom a potom „preskočilo" (FOUT)
  preload: true,
  adjustFontFallback: false,
});
