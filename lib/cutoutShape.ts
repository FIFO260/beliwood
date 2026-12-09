// ============================================================
// lib/cutoutShape.ts — tvar výrezu (pero) z alfa kanála PNG
// ============================================================
// SERVER (beží pri vykresľovaní domovskej stránky, výsledok sa drží v pamäti
// podľa adresy súboru — súbory majú jedinečné mená, takže sa nemenia).
// PREČO na serveri a nie v prehliadači: čítať pixely z obrázka v `<canvas>`
// vie prehliadač len keď úložisko posiela CORS hlavičky (Vercel Blob je cudzí
// pôvod) — inak je canvas „poškvrnený". Server obrázok jednoducho stiahne.
//
// Výstup (CutoutBands, lib/heroSplit.ts): pre 96 pásov riadkov zhora nadol
// najľavejší a najpravejší nepriehľadný stĺpec ako podiel šírky. Z neho
// HomeHero na telefóne zistí, kde pero prechádza vo výške názvu.
//
// Bezpečnosť: načíta sa LEN vlastný súbor (public/uploads, public/dev-ukazky
// v dev alebo vlastný Blob store — lib/uploads.ts → isOwnUpload), nikdy
// adresa, ktorú by mohol poslať niekto cudzí. Pri akejkoľvek chybe null →
// HomeHero použije záložný režim (názov pred perom).
// ============================================================

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { BANDS, type CutoutBands } from "./heroSplit";
import { isOwnUpload } from "./uploads";

/** Šírka, na ktorú sa výrez zmenší pre výpočet (tvar sa nemení, rýchle). */
const WIDTH = 240;
/** Pixel s alfa ≥ tejto hodnoty (0–255) je „nepriehľadný". */
const ALPHA_MIN = 48;
/** Stĺpec v páse sa počíta, až keď má aspoň toľko nepriehľadných pixelov
 *  (osamelé bodky okolo výrezu tvar nerozšíria). */
const MIN_PIXELS = 2;
/** Najväčší povolený súbor (B). */
const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Čistá funkcia: z RGBA pixelov (width × height × 4) urobí pásy tvaru.
 * Dá sa otestovať bez súboru (lib/cutoutShape.test.ts).
 */
export function bandsFromRgba(data: Uint8Array, width: number, height: number, bands = BANDS): CutoutBands {
  const rows: CutoutBands["rows"] = [];
  for (let b = 0; b < bands; b++) {
    const y1 = Math.floor((b * height) / bands);
    const y2 = Math.max(y1 + 1, Math.floor(((b + 1) * height) / bands));
    let lo = -1;
    let hi = -1;
    for (let x = 0; x < width; x++) {
      let count = 0;
      for (let y = y1; y < y2 && y < height; y++) {
        if (data[(y * width + x) * 4 + 3] >= ALPHA_MIN) count++;
      }
      if (count >= MIN_PIXELS || (y2 - y1 < MIN_PIXELS && count > 0)) {
        if (lo < 0) lo = x;
        hi = x;
      }
    }
    rows.push(lo < 0 ? null : [lo / width, (hi + 1) / width]);
  }
  return { aspect: width / height, rows };
}

/** Bajty vlastného súboru (adresa z DB), inak null. */
async function readOwnFile(url: string): Promise<Uint8Array | null> {
  // lokálne súbory: nahrávky z `next dev` a ukážky na vývoj
  if (/^\/(uploads|dev-ukazky)\/[\w.-]+$/.test(url)) {
    return readFile(path.join(process.cwd(), "public", url));
  }
  // vlastný Blob store (produkcia, preview)
  if (/^https:\/\//.test(url) && isOwnUpload(url)) {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_BYTES) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.byteLength > MAX_BYTES ? null : buf;
  }
  return null;
}

const cache = new Map<string, Promise<CutoutBands | null>>();

/**
 * Tvar výrezu podľa adresy PNG, alebo null (nepodarilo sa / nie je vlastný
 * súbor). Výsledok sa pamätá; po chybe sa zápis zmaže, aby sa to skúsilo
 * znova pri ďalšom vykreslení.
 */
export function cutoutBands(url: string | null | undefined): Promise<CutoutBands | null> {
  if (!url) return Promise.resolve(null);
  const hit = cache.get(url);
  if (hit) return hit;
  const job = (async (): Promise<CutoutBands | null> => {
    try {
      const bytes = await readOwnFile(url);
      if (!bytes) return null;
      const { data, info } = await sharp(bytes, { failOn: "none" })
        .rotate()
        .ensureAlpha()
        .resize({ width: WIDTH, withoutEnlargement: false })
        .raw()
        .toBuffer({ resolveWithObject: true });
      return bandsFromRgba(data, info.width, info.height);
    } catch (e) {
      console.error("[hero] tvar výrezu sa nepodarilo načítať:", e instanceof Error ? e.message : e);
      return null;
    }
  })();
  cache.set(url, job);
  job.then((r) => {
    if (r === null) cache.delete(url);
  });
  if (cache.size > 40) cache.delete(cache.keys().next().value as string);
  return job;
}
