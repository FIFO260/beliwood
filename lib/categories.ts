// ============================================================
// lib/categories.ts — 4 jednoduché kategórie portfólia
// ============================================================
// V databáze je dnes 12 technických kategórií (stoly, monolity,
// priecne-rezy…) a v starších dátach aj voľný text („Stôl",
// „Polica", „Kuchyňa"). Pre návštevníka stačia 4 zrozumiteľné
// (Filip 2026-12-01, koncept „Kategórie"):
//
//   nabytok  — Nábytok   (stoly, postele, knižnice, police…)
//   doplnky  — Doplnky   (hodiny, kuchynské doplnky, perá…)
//   objekty  — Objekty   (monolity, priečne rezy, korene, atypy)
//   material — Materiál  (hranoly, forsty) → patrí na /materialy,
//                          vo filtri portfólia sa neponúka
//
// Toto je LEN mapovanie pri čítaní. Skutočná zmena hodnôt v databáze
// príde vo fáze 4 (migrácia so zálohou). Filip: skontroluj prosím
// tabuľku nižšie — ak niečo sedí zle, stačí presunúť slovo.
// ============================================================

export const FILTER_GROUPS = ["nabytok", "doplnky", "objekty"] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
export type Group = FilterGroup | "material";

/** Malé písmená bez diakritiky a medzier: „Konferenčný stôl" → „konferencny-stol". */
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // odstráni dĺžne, mäkčene…
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Kľúč = normalizovaná hodnota z DB. Jednotné aj množné číslo, lebo
// staré dáta používajú oboje.
const MAP: Record<string, Group> = {
  // nábytok
  nabytok: "nabytok",
  stol: "nabytok",
  stoly: "nabytok",
  "konferencny-stol": "nabytok",
  postel: "nabytok",
  postele: "nabytok",
  kniznica: "nabytok",
  kniznice: "nabytok",
  "doska-umyvadlo": "nabytok",
  polica: "nabytok",
  police: "nabytok",
  lavica: "nabytok",
  stolicka: "nabytok",
  kreslo: "nabytok",
  skrina: "nabytok",
  // doplnky
  doplnky: "doplnky",
  hodiny: "doplnky",
  kuchyna: "doplnky",
  pero: "doplnky",
  pera: "doplnky",
  misa: "doplnky",
  // objekty
  objekty: "objekty",
  monolity: "objekty",
  "priecne-rezy": "objekty",
  korene: "objekty",
  atyp: "objekty",
  // materiál (len /materialy)
  hranoly: "material",
  forsty: "material",
};

/** Stará kategória → jedna zo 4 skupín. Neznáma hodnota → „objekty". */
export function toGroup(category: string | null | undefined): Group {
  if (!category) return "objekty";
  return MAP[normalize(category)] ?? "objekty";
}

/** Overenie hodnoty z URL (?kategoria=…) — nikdy nedôverujeme vstupu. */
export function parseFilter(value: unknown): FilterGroup | null {
  return typeof value === "string" && (FILTER_GROUPS as readonly string[]).includes(value)
    ? (value as FilterGroup)
    : null;
}
