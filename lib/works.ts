// ============================================================
// lib/works.ts — diela portfólia pre verejné stránky (len server)
// ============================================================
// Jedno miesto, kde sa riadky z tabuľky portfolio_items prevedú na
// malé, bezpečné objekty pre stránky (domov, /portfolio, detail,
// /materialy/[druh]). Do HTML ide LEN to, čo stránka zobrazí —
// žiadne interné stĺpce, ceny ani sklad (SPEC §14).
//
// VÝPADOK DATABÁZY (SPEC §9): všetko ide cez safeResult() → stránka
// dostane prázdny zoznam a príznak `failed` a ukáže pokojnú poznámku
// namiesto chyby 500.
//
// UKÁŽKY (len `next dev`): kým v DB nie je žiadne dielo, vytvoríme
// 6 ukážkových diel s fotkami z public/dev-ukazky/ (lib/devSamples.ts),
// aby sa dali posúdiť /portfolio aj detail. Majú len názov „Dielo N",
// ŽIADNY rok, drevo ani text (nič vymyslené) a štítok [ukážka].
// V builde (preview aj produkcia) neexistujú.
// ============================================================

import { getPortfolioItems } from "./db";
import { isPlaceholder } from "./placeholder";
import { safeResult } from "./safe";
import { toGroup, normalize, type Group } from "./categories";
import { DEV_SAMPLES, SAMPLE_TIMELINE } from "./devSamples";
import type { PortfolioItem } from "./portfolio";

/** Dielo tak, ako ho potrebujú verejné stránky. */
export interface Work {
  /** null = zástupné dielo (ešte nie je v databáze) */
  id: number | null;
  name: string;
  /** null = fotka chýba → zobrazí sa plocha [čoskoro] */
  img: string | null;
  wood: string | null;
  year: number | null;
  /** vlastná farba diela (fáza 4: vypočíta sa z fotky); zatiaľ null */
  tone: string | null;
  /** pôvodná kategória z DB (zobrazuje sa preložená cez `group`) */
  category: string | null;
  /** jedna zo 4 jednoduchých skupín (lib/categories.ts) */
  group: Group;
  /** kľúč druhu dreva pre /materialy/[druh], napr. „dub-bahenny" */
  speciesKey: string | null;
  /** rozmery (napr. „120 × 60 cm") — DB ich zatiaľ nemá (fáza 4) */
  dimensions: string | null;
  /** popis diela z DB (prázdny = nezobrazí sa) */
  description: string | null;
  /** fotky na detaile; zatiaľ len hlavná (galéria príde vo fáze 4) */
  photos: string[];
  /**
   * Vyrezaný predmet z fotky (PNG s priehľadným pozadím) pre efekt
   * hĺbky v hero. Pole v admine príde vo fáze 4.
   */
  cutout: string | null;
  /** true = ukážková fotka len na vývoj → štítok [ukážka] */
  sample: boolean;
}

/** Ukážkové diela dostanú ID od tejto hodnoty (len `next dev`). */
const DEV_ID_BASE = 900001;

/** Riadok z DB → bezpečný tvar pre stránku. */
export function toWork(it: PortfolioItem): Work {
  const img = isPlaceholder(it.img) ? null : it.img;
  return {
    id: it.id,
    name: it.name,
    img,
    wood: it.woodSpecies || null,
    year: it.year || null,
    tone: null,
    category: it.category || null,
    group: toGroup(it.category),
    speciesKey: it.woodSpecies ? normalize(it.woodSpecies) : null,
    dimensions: null,
    description: it.description?.trim() || null,
    photos: img ? [img] : [],
    cutout: null,
    sample: false,
  };
}

/** Prázdne zástupné dielo „Dielo N" (bez akýchkoľvek údajov). */
export function placeholderWork(name: string): Work {
  return {
    id: null,
    name,
    img: null,
    wood: null,
    year: null,
    tone: null,
    category: null,
    group: "objekty",
    speciesKey: null,
    dimensions: null,
    description: null,
    photos: [],
    cutout: null,
    sample: false,
  };
}

/** 6 ukážkových diel pre `next dev`, keď DB nemá žiadne dielo. */
function devSampleWorks(placeholderName: string): Work[] {
  return SAMPLE_TIMELINE.map((img, i) => ({
    ...placeholderWork(`${placeholderName} ${i + 1}`),
    id: DEV_ID_BASE + i,
    img,
    photos: [img],
    sample: true,
  }));
}

/** Poradie na časovej osi: najnovší rok hore, diela bez roku na konci. */
function byYearDesc(a: Work, b: Work): number {
  if (a.year === b.year) return (a.id ?? 0) - (b.id ?? 0);
  if (a.year === null) return 1;
  if (b.year === null) return -1;
  return b.year - a.year;
}

export interface WorksResult {
  /** zoradené od najnovšieho roku; skutočné diela, v dev prípadne ukážky */
  works: Work[];
  /** pôvodné riadky (domovská stránka potrebuje príznak „featured") */
  items: PortfolioItem[];
  /** true = databáza zlyhala (stránka ukáže poznámku) */
  failed: boolean;
  /** true = zoznam tvoria ukážky (len `next dev`) */
  samples: boolean;
}

/**
 * Všetky diela portfólia.
 * @param placeholderName slovo „Dielo / Piece / Stück / Praca" zo slovníka
 */
export async function getWorks(placeholderName: string): Promise<WorksResult> {
  const { data: items, failed } = await safeResult(getPortfolioItems, [], "getPortfolioItems");
  const real = items.map(toWork).sort(byYearDesc);
  if (DEV_SAMPLES && real.length === 0 && !failed) {
    return { works: devSampleWorks(placeholderName), items, failed, samples: true };
  }
  return { works: real, items, failed, samples: false };
}

export interface WorkDetail {
  work: Work;
  /** susedia na časovej osi (predošlé = novšie, ďalšie = staršie); kruhovo */
  prev: Work | null;
  next: Work | null;
}

/**
 * Jedno dielo + susedia. Vráti:
 *  - { failed: true }  … databáza zlyhala (stránka ukáže poznámku, nie 404),
 *  - { detail: null }  … dielo neexistuje (stránka zavolá notFound()),
 *  - { detail }        … nájdené.
 */
export async function getWorkDetail(
  id: number,
  placeholderName: string,
): Promise<{ failed: boolean; detail: WorkDetail | null }> {
  const { works, failed } = await getWorks(placeholderName);
  if (failed) return { failed: true, detail: null };
  const i = works.findIndex((w) => w.id === id);
  if (i === -1) return { failed: false, detail: null };
  const n = works.length;
  return {
    failed: false,
    detail: {
      work: works[i],
      prev: n > 1 ? works[(i - 1 + n) % n] : null,
      next: n > 1 ? works[(i + 1) % n] : null,
    },
  };
}

export interface YearGroup {
  /** null = diela bez roku → zobrazí sa [čoskoro] */
  year: number | null;
  works: Work[];
}

/** Zoskupenie podľa roku v poradí zoznamu (najnovší rok prvý). */
export function groupByYear(works: Work[]): YearGroup[] {
  const map = new Map<number | null, Work[]>();
  for (const w of works) {
    const list = map.get(w.year) ?? [];
    list.push(w);
    map.set(w.year, list);
  }
  return [...map.entries()].map(([year, list]) => ({ year, works: list }));
}

/** Kladné celé číslo z URL, inak null (nikdy nedôverujeme vstupu). */
export function parseId(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}
