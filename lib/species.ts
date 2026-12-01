// ============================================================
// lib/species.ts — druhy dreva pre /materialy (len server)
// ============================================================
// Tabuľka wood_products je zo starého obchodu: jeden riadok = jeden
// kus (doska, hranol…) s rozmermi, vlhkosťou, cenou a skladom. Pre
// portfólio z nej berieme LEN dve veci: názov druhu a fotku kresby.
// Rozmery, vlhkosť, cena ani sklad sa vôbec nečítajú do stránky
// (SPEC §14 — web nič nepredáva).
//
// Výsledok: jedna „vzorka" na DRUH (nie na kus), s adresou
// /materialy/<kľúč>, napr. /materialy/dub-bahenny.
// Názov druhu a krátky popis [charakter] sú v slovníkoch
// (dictionaries/*.json → materials.species.<kľúč>), nie v databáze.
//
// ČO SA ZOBRAZÍ:
//  - produkcia: len druhy, ktoré naozaj sú v databáze (žiadne
//    „vymyslené" materiály),
//  - `next dev` pri malej DB (< 4 druhy): doplnia sa druhy zo slovníka
//    s ukážkovými fotkami, aby sa dala posúdiť mriežka (ako pás druhov
//    na domovskej stránke).
// ============================================================

import { getWoodProducts, getWoodProductById } from "./db";
import { isPlaceholder } from "./placeholder";
import { safeResult, safe } from "./safe";
import { normalize } from "./categories";
import { DEV_SAMPLES, sampleForSpecies, isSample } from "./devSamples";

export interface Species {
  /** kľúč do URL a slovníka, napr. „dub-bahenny" */
  key: string;
  /** názov druhu tak, ako je v DB / labels.species (napr. „Dub bahenný") */
  name: string;
  /** fotka kresby; null → [čoskoro] */
  img: string | null;
  /** ukážková fotka (len vývoj) → štítok [ukážka] */
  sample: boolean;
}

export interface SpeciesResult {
  list: Species[];
  failed: boolean;
}

/**
 * @param knownNames názvy druhov zo slovníka (labels.species) — použijú
 *                   sa len v `next dev` na doplnenie malej databázy
 */
export async function getSpecies(knownNames: string[]): Promise<SpeciesResult> {
  const { data: rows, failed } = await safeResult(getWoodProducts, [], "getWoodProducts");

  // unikátne druhy v poradí z DB; fotka = prvá skutočná fotka druhu
  const map = new Map<string, Species>();
  for (const r of rows) {
    const name = String(r.species ?? "").trim();
    if (!name) continue;
    const key = normalize(name);
    const img = r.img && !isPlaceholder(r.img) ? r.img : null;
    const prev = map.get(key);
    if (!prev) map.set(key, { key, name, img, sample: false });
    else if (!prev.img && img) prev.img = img;
  }

  if (DEV_SAMPLES && !failed && map.size < 4) {
    for (const name of knownNames) {
      const key = normalize(name);
      if (!map.has(key)) map.set(key, { key, name, img: null, sample: false });
    }
  }

  // ukážková fotka len tam, kde skutočná chýba (mimo vývoja vždy null)
  const list = [...map.values()].map((s) => {
    if (s.img) return s;
    const sample = sampleForSpecies(s.name);
    return sample ? { ...s, img: sample, sample: isSample(sample) } : s;
  });
  return { list, failed };
}

/** Stará adresa /materialy/107 (ID kusu) → kľúč druhu, alebo null. */
export async function speciesKeyForWoodId(id: number): Promise<string | null> {
  const row = await safe(() => getWoodProductById(id), null, "getWoodProductById");
  return row?.species ? normalize(String(row.species)) : null;
}
