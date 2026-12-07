// ============================================================
// lib/species.ts — druhy dreva (materiály) pre verejný web (len server)
// ============================================================
// Od fázy 4 sa materiály čítajú z tabuliek `materials` + `material_photos`
// (spravuje ich admin): názov, [charakter], popis a fotky kresby.
// Verejné sú len materiály so stavom „published". Texty sú v jazyku
// stránky, inak slovenské (pickText v lib/works.ts).
//
// ZÁLOHY:
//  - tabuľka `materials` ešte neexistuje (migrácia sa nespustila) →
//    druhy zo starej tabuľky wood_products (len názov a fotka; rozmery,
//    cenu a sklad ani tak nečítame — SPEC §14),
//  - text / charakter v databáze prázdny → stránka použije zástupný
//    text zo slovníka (dictionaries/*.json → materials.species.<kľúč>).
// UKÁŽKY (len `next dev`): pri malej databáze (< 4 druhy) sa doplnia
// druhy zo slovníka s ukážkovými fotkami, aby sa dala posúdiť mriežka.
// ============================================================

import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db/index";
import { materialPhotosTable, materialsTable } from "./db/schema";
import { getWoodProducts, getWoodProductById } from "./db";
import { isPlaceholder } from "./placeholder";
import { safe, safeResult } from "./safe";
import { normalize } from "./categories";
import { DEV_SAMPLES, sampleForSpecies, isSample } from "./devSamples";
import { isMissingTable, pickText } from "./works";
import type { Locale } from "./i18n-config";

export interface Species {
  /** kľúč do URL a slovníka, napr. „dub-bahenny" */
  key: string;
  /** názov v jazyku stránky (inak slovenský) */
  name: string;
  nameLang: Locale;
  /** [charakter] z databázy, alebo null (stránka vezme zo slovníka) */
  character: string | null;
  /** popis z databázy, alebo null (stránka vezme zo slovníka) */
  text: string | null;
  textLang: Locale;
  /** fotka kresby (prvá); null → [čoskoro] */
  img: string | null;
  /** všetky fotky v poradí */
  photos: string[];
  /** rozmer prvej fotky (z DB), ak je známy — pomer strán pre scénu materiálov */
  imgSize?: { width: number; height: number };
  /** ukážková fotka (len vývoj) → štítok [ukážka] */
  sample: boolean;
}

export interface SpeciesResult {
  list: Species[];
  failed: boolean;
}

const empty = (p: Partial<Species> & { key: string; name: string }): Species => ({
  nameLang: "sk",
  character: null,
  text: null,
  textLang: "sk",
  img: null,
  photos: [],
  sample: false,
  ...p,
});

async function readNew(lang: Locale): Promise<Species[]> {
  const mats = await db
    .select()
    .from(materialsTable)
    .where(eq(materialsTable.status, "published"))
    .orderBy(asc(materialsTable.sortOrder), asc(materialsTable.nameSk));
  if (!mats.length) return [];
  const photos = await db
    .select()
    .from(materialPhotosTable)
    .where(inArray(materialPhotosTable.materialId, mats.map((m) => m.id)))
    .orderBy(asc(materialPhotosTable.sortOrder));
  return mats.map((m) => {
    const own = photos.filter((p) => p.materialId === m.id);
    const name = pickText(m, "name", lang);
    const ch = pickText(m, "character", lang);
    const tx = pickText(m, "text", lang);
    return empty({
      key: m.key,
      name: name.text ?? m.nameSk,
      nameLang: name.lang,
      character: ch.text,
      text: tx.text,
      textLang: tx.lang,
      img: own[0]?.url ?? null,
      photos: own.map((p) => p.url),
      imgSize: own[0] ? { width: own[0].width, height: own[0].height } : undefined,
    });
  });
}

async function readLegacy(): Promise<SpeciesResult> {
  const { data: rows, failed } = await safeResult(getWoodProducts, [], "getWoodProducts");
  const map = new Map<string, Species>();
  for (const r of rows) {
    const name = String(r.species ?? "").trim();
    if (!name) continue;
    const key = normalize(name);
    const img = r.img && !isPlaceholder(r.img) ? r.img : null;
    const prev = map.get(key);
    if (!prev) map.set(key, empty({ key, name, img, photos: img ? [img] : [] }));
    else if (!prev.img && img) Object.assign(prev, { img, photos: [img] });
  }
  return { list: [...map.values()], failed };
}

/**
 * @param known názvy druhov zo slovníka { slovenský názov: preložený } —
 *              použijú sa len v `next dev` na doplnenie malej databázy
 *              a ako preklad názvov starých (záložných) druhov
 */
export async function getSpecies(lang: Locale, known: Record<string, string> = {}): Promise<SpeciesResult> {
  let list: Species[] = [];
  let failed = false;
  try {
    list = await readNew(lang);
  } catch (e) {
    if (isMissingTable(e)) {
      const legacy = await readLegacy();
      // záložné druhy: názov preložíme podľa slovníka (labels.species)
      list = legacy.list.map((s) => ({ ...s, name: known[s.name] ?? s.name }));
      failed = legacy.failed;
    } else {
      console.error("[db] načítanie materiálov zlyhalo:", e instanceof Error ? e.message : e);
      failed = true;
    }
  }

  if (DEV_SAMPLES && !failed && list.length < 4) {
    const have = new Set(list.map((s) => s.key));
    for (const [sk, shown] of Object.entries(known)) {
      const key = normalize(sk);
      if (!have.has(key)) list.push(empty({ key, name: shown }));
    }
  }

  // ukážková fotka len tam, kde skutočná chýba (mimo vývoja vždy null)
  list = list.map((s) => {
    if (s.img) return s;
    const sample = sampleForSpecies(s.name) ?? sampleForSpecies(Object.entries(known).find(([, v]) => v === s.name)?.[0]);
    return sample ? { ...s, img: sample, photos: [sample], sample: isSample(sample) } : s;
  });
  return { list, failed };
}

/** Stará adresa /materialy/107 (ID kusu zo starého katalógu) → kľúč druhu. */
export async function speciesKeyForWoodId(id: number): Promise<string | null> {
  try {
    const rows = await db
      .select({ key: materialsTable.key })
      .from(materialsTable)
      .where(sql`${materialsTable.legacyIds}::jsonb @> ${JSON.stringify([id])}::jsonb`);
    if (rows[0]) return rows[0].key;
  } catch (e) {
    if (!isMissingTable(e)) console.error("[db] hľadanie starého ID materiálu zlyhalo:", e instanceof Error ? e.message : e);
  }
  const row = await safe(() => getWoodProductById(id), null, "getWoodProductById");
  return row?.species ? normalize(String(row.species)) : null;
}
