// ============================================================
// scripts/brand-logo.ts — logo BeliWood bez pozadia pre obe témy
// ============================================================
// (npx tsx scripts/brand-logo.ts) — spustí sa raz, keď sa zmení zdroj.
//
// Zdroj: public/brand/beliwood-znak.png (2000×2000, Filip 2026-12-07):
// pozadie presne #0C0A09 (token „night"), „Beli" krémové #F1ECE8,
// „Wood" tehlové #A55F2D. V scéne letokruhov stojí logo v kruhu — na
// svetlej téme by tmavé pozadie zostalo ako čierny disk, preto:
//  - beliwood-znak-tmava.png   priehľadné pozadie, krém + tehla (tmavá téma)
//  - beliwood-znak-svetla.png  priehľadné pozadie, krém → atrament #111111,
//                              tehla ostáva (svetlá téma)
// Oba orezané tesne na písmo (bez okraja) → v kruhu sa dá presne
// vypočítať, ako sa logo vojde.
//
// AKO SA ODDELÍ POZADIE: logo má len tri farby; vyhladené okraje sú
// zmes pozadia a farby písma. Pre každý bod sa zistí, ku ktorej farbe
// písma (krém / tehla) má bližšie, a priehľadnosť = koľko „cesty" od
// pozadia k tej farbe prešiel (projekcia). Okraje tak ostanú hladké.
// ============================================================

import path from "node:path";
import sharp from "sharp";

const SRC = path.join("public", "brand", "beliwood-znak.png");
const BG: RGB = [0x0c, 0x0a, 0x09];
const CREAM: RGB = [0xf1, 0xec, 0xe8];
const BRICK: RGB = [0xa5, 0x5f, 0x2d];
const INK: RGB = [0x11, 0x11, 0x11];
/** najväčšia šírka výstupu (next/image z neho robí menšie verzie) */
const MAX_WIDTH = 1600;

type RGB = [number, number, number];

const sub = (a: RGB, b: RGB): RGB => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: RGB, b: RGB) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Podiel farby písma v bode (0 = pozadie, 1 = čistá farba) — projekcia na úsečku pozadie→farba. */
function share(p: RGB, fg: RGB): number {
  const d = sub(fg, BG);
  return Math.min(1, Math.max(0, dot(sub(p, BG), d) / dot(d, d)));
}

async function build(out: string, creamTo: RGB) {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const p: RGB = [data[i], data[i + 1], data[i + 2]];
    const aC = share(p, CREAM);
    const aB = share(p, BRICK);
    // bližšia farba písma: tá, ktorej zmes s pozadím bod lepšie vysvetľuje
    const errC = Math.hypot(...sub(p, mix(CREAM, aC)));
    const errB = Math.hypot(...sub(p, mix(BRICK, aB)));
    const [a, color] = errC <= errB ? [aC, creamTo] : [aB, BRICK];
    const alpha = a < 0.02 ? 0 : Math.round(a * 255);
    rgba[j] = color[0];
    rgba[j + 1] = color[1];
    rgba[j + 2] = color[2];
    rgba[j + 3] = alpha;
  }
  const img = sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } });
  // orezať tesne na písmo (priehľadný okraj preč)
  const trimmed = await img.png().toBuffer().then((b) => sharp(b).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true }));
  await sharp(trimmed.data)
    .resize({ width: Math.min(MAX_WIDTH, trimmed.info.width), withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${out}: ${meta.width}×${meta.height}`);
}

const mix = (fg: RGB, a: number): RGB => [BG[0] + (fg[0] - BG[0]) * a, BG[1] + (fg[1] - BG[1]) * a, BG[2] + (fg[2] - BG[2]) * a];

async function main() {
  await build(path.join("public", "brand", "beliwood-znak-tmava.png"), CREAM);
  await build(path.join("public", "brand", "beliwood-znak-svetla.png"), INK);
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
