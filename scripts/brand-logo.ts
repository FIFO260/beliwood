// ============================================================
// scripts/brand-logo.ts — značka BeliWood: logo, logotyp, ikony
// ============================================================
// (npx tsx scripts/brand-logo.ts) — spustí sa raz, keď sa zmení zdroj.
// Vyrobí tri veci (všetko v novej palete, bez limetkovej — CLAUDE.md):
//  1) LOGO „Beli / Wood" pod sebou bez pozadia (scéna letokruhov),
//  2) LOGOTYP „BeliWood" v riadku (hlavička webu) — SVG + dáta pre
//     komponent components/ui/Logotype.tsx (Filip 2026-12-07),
//  3) IKONY webu (karta prehliadača, plocha telefónu) na nočnom pozadí.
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
// AKO SA ODDELÍ POZADIE: logo má len tri farby; vyhladené okraje sú
// zmes pozadia a farby písma. Pre každý bod sa zistí, ku ktorej farbe
// písma (krém / tehla) má bližšie, a priehľadnosť = koľko „cesty" od
// pozadia k tej farbe prešiel (projekcia). Okraje tak ostanú hladké.
// ============================================================

import { readFileSync, writeFileSync } from "node:fs";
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
  const file = (beliFill: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="BeliWood">${shapesSvg(beli, beliFill)}${shapesSvg(wood, hex(BRICK))}</svg>\n`;
  writeFileSync(path.join("public", "brand", "beliwood-logo.svg"), file(hex(CREAM)));
  writeFileSync(path.join("public", "brand", "beliwood-logo-svetla.svg"), file(hex(INK)));
  // dáta pre komponent (farba „Beli" = currentColor → sleduje farbu navigácie)
  const ts = `// VYGENEROVANÉ skriptom scripts/brand-logo.ts — needitovať ručne.
// Tvary logotypu BeliWood (zdroj public/logo.svg, nová paleta).
export const LOGOTYPE_VIEWBOX = ${JSON.stringify(viewBox)};
export const LOGOTYPE_RATIO = ${((info.width + 2 * pad) / (info.height + 2 * pad)).toFixed(4)};
export const LOGOTYPE_BELI = ${JSON.stringify(beli)};
export const LOGOTYPE_WOOD = ${JSON.stringify(wood)};
`;
  writeFileSync(path.join("components", "ui", "logotype.generated.ts"), ts);
  console.log(`logotyp: viewBox ${viewBox} (pomer ${((info.width + 2 * pad) / (info.height + 2 * pad)).toFixed(2)} : 1)`);
}

// ── 3) IKONY ─────────────────────────────────────────────────
// Logo pod sebou (krém + tehla) v štvorci na nočnom pozadí, s okrajom
// 14 %. Next.js (konvencia app/icon.png, app/apple-icon.png) z nich
// sám vloží <link> na KAŽDEJ stránke (aj admin a 404).
async function icons() {
  const logo = path.join("public", "brand", "beliwood-znak-tmava.png");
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
  await build(path.join("public", "brand", "beliwood-znak-tmava.png"), CREAM);
  await build(path.join("public", "brand", "beliwood-znak-svetla.png"), INK);
  await logotype();
  await icons();
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
