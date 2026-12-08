// ============================================================
// scripts/brand-logo.ts — značka BeliWood: logo, logotyp, ikony
// ============================================================
// (npx tsx scripts/brand-logo.ts) — spustí sa raz, keď sa zmení zdroj.
// Vyrobí tri veci pre TRI TÉMY (Pôvodná, Tmavá, Svetlá — Filip 2026-12-08):
//  1) LOGO „Beli / Wood" pod sebou bez pozadia (scéna letokruhov),
//  2) LOGOTYP „BeliWood" v riadku (hlavička webu) — SVG + dáta pre
//     komponent components/ui/Logotype.tsx (Filip 2026-12-07),
//  3) IKONY webu (karta prehliadača, plocha telefónu) — v Pôvodnej
//     palete (atramentové pozadie), lebo je predvolená.
//
// ── 1) LOGO pod sebou ────────────────────────────────────────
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
// Pôvodná téma (Filip 2026-12-08, Matejovo prianie): zdroj
// public/brand/beliwood-znak-povodna.png (2000×2000) v PÔVODNEJ palete —
// pozadie presne #0D1321 (atrament), „Beli" #FFEDDF (ľan), „Wood"
// #C5D86D (limetka). Rovnaký postup s inými tromi farbami:
//  - beliwood-znak-povodna-pruhladna.png  priehľadné, ľan + limetka
//
// AKO SA ODDELÍ POZADIE: logo má len tri farby; vyhladené okraje sú
// zmes pozadia a farby písma. Pre každý bod sa zistí, ku ktorej farbe
// písma (krém / tehla) má bližšie, a priehľadnosť = koľko „cesty" od
// pozadia k tej farbe prešiel (projekcia). Okraje tak ostanú hladké.
// ============================================================

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

type RGB = [number, number, number];

/**
 * Paleta zdrojového obrázka: presné farby pozadia, „Beli" a „Wood".
 * Podľa nich sa oddelí pozadie (každý zdroj má len tieto tri farby
 * + vyhladené okraje medzi nimi).
 */
interface Palette {
  src: string;
  bg: RGB;
  beli: RGB;
  wood: RGB;
}

// NOVÁ paleta (Tmavá / Svetlá téma)
const BG: RGB = [0x0c, 0x0a, 0x09];
const CREAM: RGB = [0xf1, 0xec, 0xe8];
const BRICK: RGB = [0xa5, 0x5f, 0x2d];
const INK: RGB = [0x11, 0x11, 0x11];
const NEW: Palette = { src: path.join("public", "brand", "beliwood-znak.png"), bg: BG, beli: CREAM, wood: BRICK };

// PÔVODNÁ paleta (Pôvodná téma, predvolená)
const ORIG_INK: RGB = [0x0d, 0x13, 0x21];
const LINEN: RGB = [0xff, 0xed, 0xdf];
const LIME: RGB = [0xc5, 0xd8, 0x6d];
const ORIGINAL: Palette = { src: path.join("public", "brand", "beliwood-znak-povodna.png"), bg: ORIG_INK, beli: LINEN, wood: LIME };
/** najväčšia šírka výstupu (next/image z neho robí menšie verzie) */
const MAX_WIDTH = 1600;

const sub = (a: RGB, b: RGB): RGB => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: RGB, b: RGB) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Podiel farby písma v bode (0 = pozadie, 1 = čistá farba) — projekcia na úsečku pozadie→farba. */
function share(p: RGB, fg: RGB, bg: RGB): number {
  const d = sub(fg, bg);
  return Math.min(1, Math.max(0, dot(sub(p, bg), d) / dot(d, d)));
}

/**
 * Logo bez pozadia zo zdroja v palete `pal`. „Beli" sa prefarbí na
 * `beliTo` (napr. krém → atrament pre svetlú tému), „Wood" ostáva.
 */
async function build(pal: Palette, out: string, beliTo: RGB) {
  const { bg, beli, wood } = pal;
  const { data, info } = await sharp(pal.src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const p: RGB = [data[i], data[i + 1], data[i + 2]];
    const aC = share(p, beli, bg);
    const aB = share(p, wood, bg);
    // bližšia farba písma: tá, ktorej zmes s pozadím bod lepšie vysvetľuje
    const errC = Math.hypot(...sub(p, mix(beli, aC, bg)));
    const errB = Math.hypot(...sub(p, mix(wood, aB, bg)));
    const [a, color] = errC <= errB ? [aC, beliTo] : [aB, wood];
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

/** Zmes pozadia a farby písma v pomere a (0 = pozadie, 1 = farba). */
const mix = (fg: RGB, a: number, bg: RGB): RGB => [bg[0] + (fg[0] - bg[0]) * a, bg[1] + (fg[1] - bg[1]) * a, bg[2] + (fg[2] - bg[2]) * a];

// ── 2) LOGOTYP v riadku ──────────────────────────────────────
// Zdroj: public/logo.svg (pôvodný logotyp v STAREJ palete: atramentový
// obdĺžnik, „Beli" ľanové, „Wood" limetkové). Tvary písmen sa prevezmú
// bez zmeny; pozadie sa zahodí a farby sa vymenia za novú paletu.
// Výsledok má tesný viewBox (orezaný na písmo) → v hlavičke sa dá
// presne nastaviť výška.

const LOGOTYPE_SRC = path.join("public", "logo.svg");
const hex = (c: RGB) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

interface Shape {
  transform: string;
  d: string;
}

/** Tvary „Beli" a „Wood" zo starého SVG (rect → path, transformácie spojené). */
function parseLogotype(svg: string): { beli: Shape[]; wood: Shape[] } {
  const beli: Shape[] = [];
  const wood: Shape[] = [];
  // „Beli": vnútorné skupiny v <g id="BeliWood" transform=…>
  const outer = svg.match(/<g id="BeliWood" transform="([^"]+)">([\s\S]*?)<\/g>\s*<\/g>/);
  if (!outer) throw new Error("logo.svg: nenašla sa skupina BeliWood");
  for (const m of (outer[2] + "</g>").matchAll(/<g transform="([^"]+)">\s*<path d="([^"]+)"/g)) {
    beli.push({ transform: `${outer[1]} ${m[1]}`, d: m[2] });
  }
  // „Wood": samostatné skupiny za ňou (path alebo rect)
  const after = svg.slice(svg.indexOf(outer[0]) + outer[0].length);
  for (const m of after.matchAll(/<g transform="([^"]+)">\s*<(path|rect)([^>]+)\/>/g)) {
    const attrs = m[3];
    let d: string;
    if (m[2] === "path") d = attrs.match(/d="([^"]+)"/)![1];
    else {
      const n = (k: string) => attrs.match(new RegExp(`${k}="([^"]+)"`))![1];
      d = `M${n("x")},${n("y")}h${n("width")}v${n("height")}h-${n("width")}Z`;
    }
    wood.push({ transform: m[1], d });
  }
  if (beli.length !== 4 || wood.length !== 5) throw new Error(`logo.svg: čakal som 4 + 5 tvarov, je ${beli.length} + ${wood.length}`);
  return { beli, wood };
}

const shapesSvg = (shapes: Shape[], fill: string) =>
  `<g fill="${fill}">${shapes.map((s) => `<g transform="${s.transform}"><path d="${s.d}"/></g>`).join("")}</g>`;

async function logotype() {
  const { beli, wood } = parseLogotype(readFileSync(LOGOTYPE_SRC, "utf8"));
  // tesný rámik: vykresliť v pôvodnom viewBoxe a orezať priehľadný okraj
  const W = 1134;
  const H = 341;
  const probe = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${shapesSvg(beli, "#fff")}${shapesSvg(wood, "#fff")}</svg>`;
  const { info } = await sharp(Buffer.from(probe)).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const pad = 2;
  const x = -(info.trimOffsetLeft ?? 0) - pad;
  const y = -(info.trimOffsetTop ?? 0) - pad;
  const viewBox = `${x} ${y} ${info.width + 2 * pad} ${info.height + 2 * pad}`;
  const file = (beliFill: RGB, woodFill: RGB) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="BeliWood">${shapesSvg(beli, hex(beliFill))}${shapesSvg(wood, hex(woodFill))}</svg>\n`;
  writeFileSync(path.join("public", "brand", "beliwood-logo.svg"), file(CREAM, BRICK));
  writeFileSync(path.join("public", "brand", "beliwood-logo-svetla.svg"), file(INK, BRICK));
  // Pôvodná: ľan + limetka (ako public/brand/beliwood-logo-povodna-pilulka.png,
  // len bez atramentovej pilulky — priehľadné pozadie)
  writeFileSync(path.join("public", "brand", "beliwood-logo-povodna.svg"), file(LINEN, LIME));
  // dáta pre komponent (farba „Beli" = currentColor → sleduje farbu navigácie)
  const ts = `// VYGENEROVANÉ skriptom scripts/brand-logo.ts — needitovať ručne.
// Tvary logotypu BeliWood (zdroj public/logo.svg). Farby dáva CSS
// (currentColor + var(--logo-wood)) podľa témy.
export const LOGOTYPE_VIEWBOX = ${JSON.stringify(viewBox)};
export const LOGOTYPE_RATIO = ${((info.width + 2 * pad) / (info.height + 2 * pad)).toFixed(4)};
export const LOGOTYPE_BELI = ${JSON.stringify(beli)};
export const LOGOTYPE_WOOD = ${JSON.stringify(wood)};
`;
  writeFileSync(path.join("components", "ui", "logotype.generated.ts"), ts);
  console.log(`logotyp: viewBox ${viewBox} (pomer ${((info.width + 2 * pad) / (info.height + 2 * pad)).toFixed(2)} : 1)`);
}

// ── 3) IKONY ─────────────────────────────────────────────────
// Logo pod sebou v štvorci s okrajom 14 %. Ikona nemôže sledovať tému,
// ktorú si návštevník vybral (prehliadač ju načíta raz pre celý web),
// preto je v predvolenej PÔVODNEJ palete: ľan + limetka na atramente
// (Filip 2026-12-08). Next.js (konvencia app/icon.png,
// app/apple-icon.png) z nich sám vloží <link> na KAŽDEJ stránke.
async function icons() {
  const logo = path.join("public", "brand", "beliwood-znak-povodna-pruhladna.png");
  const BG = ORIG_INK;
  for (const [out, size] of [
    [path.join("app", "icon.png"), 512],
    [path.join("app", "apple-icon.png"), 180],
  ] as const) {
    const inner = Math.round(size * 0.72);
    const mark = await sharp(logo).resize({ width: inner, height: inner, fit: "inside" }).toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: { r: BG[0], g: BG[1], b: BG[2], alpha: 1 } } })
      .composite([{ input: mark, gravity: "center" }])
      .png({ compressionLevel: 9 })
      .toFile(out);
    console.log(`${out}: ${size}×${size}`);
  }
}

async function main() {
  await build(NEW, path.join("public", "brand", "beliwood-znak-tmava.png"), CREAM);
  await build(NEW, path.join("public", "brand", "beliwood-znak-svetla.png"), INK);
  await build(ORIGINAL, path.join("public", "brand", "beliwood-znak-povodna-pruhladna.png"), LINEN);
  await logotype();
  await icons();
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
