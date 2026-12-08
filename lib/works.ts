// ============================================================
// lib/works.ts — diela portfólia pre verejné stránky (len server)
// ============================================================
// Od fázy 4 sa diela čítajú z tabuliek `works` + `work_photos`
// (spravuje ich admin). Do HTML ide LEN to, čo stránka zobrazí —
// žiadne interné stĺpce (SPEC §14).
//
// JAZYK: názov a popis sa berú v jazyku stránky; ak preklad chýba,
// použije sa SLOVENSKÝ text a Work si zapamätá jazyk textu
// (nameLang / descriptionLang), aby stránka mohla dať lang="sk".
// Verejné sú len diela so stavom „published".
//
// VÝPADOK DATABÁZY (SPEC §9): všetko ide cez zachytenie chýb →
// prázdny zoznam a príznak `failed` (stránka ukáže pokojnú poznámku).
// PRECHOD: ak tabuľka `works` ešte neexistuje (migrácia 0001_admin sa
// na danej databáze nespustila — napr. produkcia pred nasadením),
// zoznam sa načíta zo STARÝCH tabuliek (portfolio_items + products),
// aby web nespadol. Po nasadení migrácie táto vetva nikdy nebeží.
//
// UKÁŽKY (len `next dev`): kým nie je žiadne dielo, vytvoria sa
// ukážkové s fotkami z public/dev-ukazky/ (štítok [ukážka]).
// ============================================================

import { asc, eq, inArray } from "drizzle-orm";
import { db } from "./db/index";
import { materialsTable, workPhotosTable, worksTable } from "./db/schema";
import { getPortfolioItems, getProductRows } from "./db";
import { isPlaceholder } from "./placeholder";
import { safeResult } from "./safe";
import { toGroup, normalize, type Group } from "./categories";
import { DEV_SAMPLES, SAMPLE_TIMELINE } from "./devSamples";
import type { FrameInput } from "./photoFrame";
import type { Locale } from "./i18n-config";

/** Čo Photo potrebuje vedieť o fotke, aby ju správne zarámovalo. */
export interface PhotoFrameMeta extends FrameInput {
  /** malá rozmazaná kópia (data URI) alebo null */
  blur: string | null;
}

/** Výrez fotky pre hero (2026-12-08: výrez patrí fotke, nie dielu). */
export interface PhotoCutout {
  url: string;
  /** stred x, y a šírka v % fotky */
  pos: { x: number; y: number; scale: number };
}

/** Dielo tak, ako ho potrebujú verejné stránky. */
export interface Work {
  /** časť adresy /portfolio/<id>; null = zástupné dielo (ešte nie je v databáze) */
  id: string | null;
  name: string;
  /** jazyk, v ktorom je `name` (sk pri chýbajúcom preklade) */
  nameLang: Locale;
  /** null = fotka chýba → zobrazí sa plocha [čoskoro] */
  img: string | null;
  /** zobrazený materiál: názov dreva alebo voľný text */
  wood: string | null;
  year: number | null;
  /** tón diela (#rrggbb) z hlavnej fotky alebo ručne vybraný */
  tone: string | null;
  /** zobrazená kategória (stránka ju doplní preloženú podľa `group`) */
  category: string | null;
  group: Group;
  /** kľúč materiálu pre /materialy/[druh] */
  speciesKey: string | null;
  dimensions: string | null;
  description: string | null;
  descriptionLang: Locale;
  /** všetky fotky v poradí; prvá = hlavná */
  photos: string[];
  /** rámovanie k fotkám (rovnaké poradie ako `photos`; lib/photoFrame.ts) */
  frames: PhotoFrameMeta[];
  /** id fotiek v DB (rovnaké poradie ako `photos`; zástupné diela []) —
   *  podľa nich sa hľadá fotka hero zvolená pre tému */
  photoIds: number[];
  /** výrez ku každej fotke (rovnaké poradie ako `photos`; null = nemá) */
  cutouts: (PhotoCutout | null)[];
  /** rozmery hlavnej fotky (pre výpočet polohy výrezu v hero) */
  photoSize: { width: number; height: number } | null;
  /** výrez HLAVNEJ fotky pre hero: priehľadné PNG */
  cutout: string | null;
  /** poloha výrezu v % hlavnej fotky (stred x, y; šírka scale) */
  cutoutPos: { x: number; y: number; scale: number } | null;
  /** true = ukážková fotka len na vývoj → štítok [ukážka] */
  sample: boolean;
}

/** Work s predvolenými hodnotami — menej opakovania pri tvorbe. */
function makeWork(p: Partial<Work> & { name: string }): Work {
  return {
    id: null,
    nameLang: "sk",
    img: null,
    wood: null,
    year: null,
    tone: null,
    category: null,
    group: "objekty",
    speciesKey: null,
    dimensions: null,
    description: null,
    descriptionLang: "sk",
    photos: [],
    frames: [],
    photoIds: [],
    cutouts: [],
    photoSize: null,
    cutout: null,
    cutoutPos: null,
    sample: false,
    ...p,
  };
}

/** Prázdne zástupné dielo „Dielo N" (bez akýchkoľvek údajov). */
export const placeholderWork = (name: string): Work => makeWork({ name });

/** Ukážkové diela pre `next dev`, keď databáza nemá žiadne dielo. */
function devSampleWorks(placeholderName: string): Work[] {
  return SAMPLE_TIMELINE.map((img, i) =>
    makeWork({ name: `${placeholderName} ${i + 1}`, id: String(900001 + i), img, photos: [img], sample: true }),
  );
}

/** Poradie na časovej osi: najnovší rok hore, diela bez roku na konci. */
function byYearDesc(a: Work, b: Work): number {
  if (a.year === b.year) return 0; // stabilné: zachová poradie z databázy
  if (a.year === null) return 1;
  if (b.year === null) return -1;
  return b.year - a.year;
}

/** Chyba „tabuľka neexistuje" (kód 42P01), aj keď ju drizzle obalí. */
export function isMissingTable(e: unknown): boolean {
  const code = (e as { code?: string })?.code ?? (e as { cause?: { code?: string } })?.cause?.code;
  return code === "42P01";
}

const L = { sk: "Sk", en: "En", de: "De", pl: "Pl" } as const;

/** Text v jazyku stránky, inak slovenský; vráti aj jazyk použitého textu. */
export function pickText(row: object, prefix: string, lang: Locale): { text: string | null; lang: Locale } {
  const r = row as Record<string, unknown>;
  const own = r[`${prefix}${L[lang]}`];
  if (typeof own === "string" && own.trim()) return { text: own, lang };
  const sk = r[`${prefix}Sk`];
  return { text: typeof sk === "string" && sk.trim() ? sk : null, lang: "sk" };
}

/** I18nText z admina (JSON) → text v jazyku stránky, inak slovenský, inak null. */
export function pickI18n(t: { sk: string; en?: string | null; de?: string | null; pl?: string | null } | null | undefined, lang: Locale): string | null {
  if (!t) return null;
  const own = t[lang];
  return (typeof own === "string" && own.trim() ? own : t.sk) || null;
}

// ─── čítanie z nových tabuliek ──────────────────────────────

async function readNew(lang: Locale): Promise<Work[]> {
  const rows = await db.select().from(worksTable).where(eq(worksTable.status, "published")).orderBy(asc(worksTable.id));
  if (!rows.length) return [];
  const [photos, mats] = await Promise.all([
    db
      .select()
      .from(workPhotosTable)
      .where(inArray(workPhotosTable.workId, rows.map((r) => r.id)))
      .orderBy(asc(workPhotosTable.sortOrder)),
    db.select().from(materialsTable).where(eq(materialsTable.status, "published")),
  ]);
  const matByKey = new Map(mats.map((m) => [m.key, m]));

  return rows
    .map((r) => {
      const own = photos.filter((p) => p.workId === r.id);
      const name = pickText(r, "name", lang);
      const desc = pickText(r, "description", lang);
      const mat = r.wood ? matByKey.get(r.wood) : undefined;
      // výrez každej fotky (len kompletný: súbor + poloha + veľkosť)
      const cutouts = own.map((p): PhotoCutout | null =>
        p.cutoutUrl && p.cutoutX !== null && p.cutoutY !== null && p.cutoutScale !== null
          ? { url: p.cutoutUrl, pos: { x: p.cutoutX, y: p.cutoutY, scale: p.cutoutScale } }
          : null,
      );
      return makeWork({
        id: String(r.id),
        name: name.text ?? "—",
        nameLang: name.lang,
        img: own[0]?.url ?? null,
        photos: own.map((p) => p.url),
        frames: own.map((p) => ({
          width: p.width,
          height: p.height,
          fit: (p.fit as PhotoFrameMeta["fit"]) ?? null,
          focalX: p.focalX,
          focalY: p.focalY,
          blur: p.blurData,
        })),
        photoIds: own.map((p) => p.id),
        cutouts,
        photoSize: own[0] ? { width: own[0].width, height: own[0].height } : null,
        // zobrazený materiál: názov dreva (v jazyku stránky), inak voľný text
        wood: mat ? (pickText(mat, "name", lang).text ?? mat.nameSk) : r.materialNote || null,
        speciesKey: mat?.key ?? null,
        year: r.year,
        tone: r.tone,
        group: r.group,
        dimensions: r.dimensions,
        description: desc.text,
        descriptionLang: desc.lang,
        // hero bez zvolenej fotky pre tému ukáže hlavnú fotku s jej výrezom
        cutout: cutouts[0]?.url ?? null,
        cutoutPos: cutouts[0]?.pos ?? null,
      });
    })
    .sort(byYearDesc);
}

// ─── záloha: staré tabuľky (len kým migrácia nebeží) ────────

async function readLegacy(): Promise<{ works: Work[]; failed: boolean }> {
  const [{ data: items, failed: f1 }, { data: products, failed: f2 }] = await Promise.all([
    safeResult(getPortfolioItems, [], "getPortfolioItems"),
    safeResult(getProductRows, [], "getProductRows"),
  ]);
  const works = [
    ...items.map((it) =>
      makeWork({
        id: `v${it.id}`, // staré ID nemajú adresu /portfolio/<číslo> — to patrí novým dielam
        name: it.name,
        img: isPlaceholder(it.img) ? null : it.img,
        photos: isPlaceholder(it.img) ? [] : [it.img],
        wood: it.woodSpecies || null,
        year: it.year || null,
        group: toGroup(it.category),
        speciesKey: it.woodSpecies ? normalize(it.woodSpecies) : null,
        description: it.description?.trim() || null,
      }),
    ),
    ...products.map((p) =>
      makeWork({
        id: `v${p.id}`,
        name: p.name,
        img: isPlaceholder(p.img) ? null : p.img,
        photos: isPlaceholder(p.img) ? [] : [p.img],
        wood: p.material?.trim() || null,
        group: toGroup(p.category),
        dimensions: p.dimensions?.trim() || null,
        description: p.description?.trim() || null,
      }),
    ),
  ].sort(byYearDesc);
  return { works, failed: f1 && f2 };
}

export interface WorksResult {
  /** zoradené od najnovšieho roku; v dev prípadne ukážky */
  works: Work[];
  /** true = databáza zlyhala (stránka ukáže poznámku) */
  failed: boolean;
  /** true = zoznam tvoria ukážky (len `next dev`) */
  samples: boolean;
}

/**
 * Všetky verejné diela.
 * @param placeholderName slovo „Dielo / Piece / Stück / Praca" zo slovníka
 */
export async function getWorks(placeholderName: string, lang: Locale): Promise<WorksResult> {
  let real: Work[] = [];
  let failed = false;
  try {
    real = await readNew(lang);
  } catch (e) {
    if (isMissingTable(e)) {
      const legacy = await readLegacy();
      real = legacy.works;
      failed = legacy.failed;
    } else {
      console.error("[db] načítanie diel zlyhalo:", e instanceof Error ? e.message : e);
      failed = true;
    }
  }
  if (DEV_SAMPLES && real.length === 0 && !failed) {
    return { works: devSampleWorks(placeholderName), failed, samples: true };
  }
  return { works: real, failed, samples: false };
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
  id: string,
  placeholderName: string,
  lang: Locale,
): Promise<{ failed: boolean; detail: WorkDetail | null }> {
  const { works, failed } = await getWorks(placeholderName, lang);
  if (failed) return { failed: true, detail: null };
  const i = works.findIndex((w) => w.id === id);
  if (i === -1) return { failed: false, detail: null };
  const n = works.length;
  return {
    failed: false,
    detail: { work: works[i], prev: n > 1 ? works[(i - 1 + n) % n] : null, next: n > 1 ? works[(i + 1) % n] : null },
  };
}

export interface YearGroup {
  /** null = diela bez roku → zobrazí sa [bez roku] */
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

/** ID diela z URL: „12" (nové) alebo „v10" (stará adresa/záloha); inak null. */
export function parseId(raw: string): string | null {
  return /^v?[1-9]\d{0,8}$/.test(raw) ? raw : null;
}

/** Stará adresa /portfolio/v10 (výrobok) → nové ID diela, alebo null. */
export async function newIdForLegacy(raw: string): Promise<string | null> {
  const m = /^v([1-9]\d{0,8})$/.exec(raw);
  if (!m) return null;
  try {
    const rows = await db
      .select({ id: worksTable.id, source: worksTable.legacySource })
      .from(worksTable)
      .where(eq(worksTable.legacyId, Number(m[1])));
    // v starých adresách „v<číslo>" bol výrobok (products) alebo dielo (portfolio_items)
    const hit = rows.find((r) => r.source === "products") ?? rows[0];
    return hit ? String(hit.id) : null;
  } catch {
    return null;
  }
}

/**
 * Dielo „pohľadom" jednej jeho fotky: zvolená fotka (index `i`) sa stane
 * hlavnou — img, prvé rámovanie, rozmery a výrez. Hero tak môže v každej
 * téme ukázať inú fotku toho istého diela (Filip 2026-12-08: Pôvodná =
 * pero na lúke, Tmavá a Svetlá = pero na stole) bez zmeny komponentu.
 */
export function workWithPhoto(w: Work, i: number): Work {
  if (i <= 0 || i >= w.photos.length) return w;
  const f = w.frames[i];
  const cut = w.cutouts[i] ?? null;
  return {
    ...w,
    img: w.photos[i],
    photos: [w.photos[i], ...w.photos.filter((_, k) => k !== i)],
    frames: [f, ...w.frames.filter((_, k) => k !== i)],
    photoIds: [w.photoIds[i], ...w.photoIds.filter((_, k) => k !== i)],
    cutouts: [cut, ...w.cutouts.filter((_, k) => k !== i)],
    photoSize: f ? { width: f.width, height: f.height } : w.photoSize,
    cutout: cut?.url ?? null,
    cutoutPos: cut?.pos ?? null,
  };
}
