// ============================================================
// scripts/check-dict.ts — kontrola slovníkov (npm run check:dict)
// ============================================================
// Overí tri veci a pri chybe skončí s kódom 1:
//  1) všetky 4 jazyky (sk, en, de, pl) majú PRESNE rovnaké kľúče —
//     chýbajúci preklad by sa na webe ukázal ako prázdne miesto,
//  2) žiadny text nesmie pôsobiť ako predaj alebo ponuka služieb
//     (CLAUDE.md, SPEC §14) — zoznam zakázaných slov nižšie,
//  3) vypíše zástupné texty (_placeholders), ktoré ešte čakajú na
//     skutočné texty od Filipa / Mateja (len informácia, nie chyba).
// Predajné sekcie (cart, checkout, success, detail) sú výnimka: ich
// texty sú vypnuté za príznakom predaja (lib/i18n.ts).
// ============================================================

import { readFileSync } from "node:fs";

const LANGS = ["sk", "en", "de", "pl"] as const;
type Json = { [k: string]: unknown };

/** Všetky cesty k textom, napr. „portfolio.count.one". */
function paths(obj: unknown, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj as Json)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object" && !Array.isArray(v)) paths(v, p).forEach((val, key) => out.set(key, val));
      else out.set(p, Array.isArray(v) ? v.join(" ") : String(v));
    }
  }
  return out;
}

const dicts = Object.fromEntries(
  LANGS.map((l) => [l, JSON.parse(readFileSync(`dictionaries/${l}.json`, "utf8")) as Json]),
) as Record<(typeof LANGS)[number], Json>;
const flat = Object.fromEntries(LANGS.map((l) => [l, paths(dicts[l])])) as Record<string, Map<string, string>>;

let errors = 0;

// 1) rovnaké kľúče
const base = [...flat.sk.keys()];
for (const l of LANGS.slice(1)) {
  const keys = new Set(flat[l].keys());
  const missing = base.filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !flat.sk.has(k));
  if (missing.length || extra.length) {
    errors++;
    console.error(`✗ ${l}: chýba ${missing.length} kľúčov, navyše ${extra.length}`);
    missing.slice(0, 20).forEach((k) => console.error(`    chýba  ${k}`));
    extra.slice(0, 20).forEach((k) => console.error(`    navyše ${k}`));
  }
}
if (!errors) console.log(`✓ kľúče: všetky 4 jazyky zhodné (${base.length} textov)`);

// 2) zakázané slová (predaj / ponuka služieb) — mimo predajných sekcií
const SALES_SECTIONS = ["cart.", "checkout.", "success.", "detail.", "_placeholders"];
// Pozor: \b v JavaScripte nepozná diakritiku, preto pri slovách s mäkčeňom/
// dĺžňom (dodať, kúpiť, zákazka…) hranicu slova nepoužívame — hľadá sa
// ako časť slova (výnimky vety, ktoré predaj popierajú, sú v ALLOW).
const FORBIDDEN = new RegExp(
  [
    // slovenčina
    "\\b(cena|ceny|cenu|cenník\\w*|košík\\w*|objedna\\w*|objednávk\\w*|skladom|na sklad\\w*|na mieru|na objednávku|cenová ponuka)\\b",
    "dodať|dodáme|dodáv\\w*|zákazk\\w*|predaj\\w*|predám|kúpi\\w*|zakúpi\\w*|ponúk\\w*|poštovn\\w*|doprav\\w*",
    // angličtina
    "\\b(price\\w*|cart|order\\w*|in stock|made to measure|bespoke|custom order|commission\\w*|buy|purchase\\w*|delivery|shipping)\\b",
    // nemčina
    "\\b(preis\\w*|warenkorb|bestell\\w*|auf lager|nach maß|kaufen|lieferung|versand)\\b",
    // poľština
    "\\b(koszyk\\w*|zamów\\w*|zamówieni\\w*|na magazynie|na wymiar|kupi\\w*|dostaw(a|y|ę|ą|ie|om)|wysyłk\\w*)\\b",
    "€",
  ].join("|"),
  "i",
);
// Výnimky: vety, ktoré predaj výslovne POPIERAJÚ („web nemá objednávky")
const ALLOW = new Set(["privacy.intro"]);
let hits = 0;
for (const l of LANGS) {
  flat[l].forEach((text, key) => {
    if (SALES_SECTIONS.some((s) => key.startsWith(s)) || ALLOW.has(key)) return;
    const m = text.match(FORBIDDEN);
    if (m) {
      hits++;
      console.error(`✗ ${l} ${key}: zakázané slovo „${m[0]}"`);
    }
  });
}
if (hits) errors++;
else console.log("✓ zakázané slová: 0 (mimo sekcií za príznakom predaja)");

// 3) zástupné texty — len prehľad
const ph = (dicts.sk._placeholders as string[] | undefined) ?? [];
console.log(`ℹ zástupné texty čakajúce na skutočné (${ph.length}): ${ph.join(", ")}`);

process.exit(errors ? 1 : 0);
