// ============================================================
// lib/photoColor.ts — 5 farieb z fotky (paleta pre „tón" diela)
// ============================================================
// Filip 2026-12-02: pri nahraní fotky server vypočíta 5 kandidátov
// farby; prvý sa použije ako tón diela (plocha pri načítaní, štvorček
// na časovej osi). Matej si môže ťuknúť na iný alebo dať „Reset".
// Žiadne ručné zadávanie hex — farba má vychádzať z dreva
// (DESIGN.md „The Wood Sets the Colour Rule").
//
// POSTUP (rýchly, bez knižníc okrem sharp):
//  1) fotka sa zmenší na 64 × 64 bodov (4 096 farieb stačí),
//  2) každý bod → odtieň/sýtosť/jas (HSL); príliš tmavé, svetlé alebo
//     sivé body sa vynechajú (pozadie, tiene, odlesky),
//  3) body sa zoskupia do „košov" podľa odtieňa a jasu; teplé odtiene
//     dreva (10°–45°) majú väčšiu váhu,
//  4) z najväčších košov sa vyberie 5 navzájom dosť odlišných farieb
//     (priemer košov). Ak ich je menej, doplnia sa tmavšie/svetlejšie
//     varianty prvej farby.
// Výsledok: ["#a55f2d", …] — vždy presne 5 položiek.
// ============================================================

import sharp from "sharp";

/** Záloha = tehlová z DESIGN.md (Fired Brick), keď sa nedá nič zistiť. */
export const FALLBACK_TONE = "#a55f2d";

type RGB = [number, number, number];

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === rn ? ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60 : max === gn ? ((bn - rn) / d + 2) * 60 : ((rn - gn) / d + 4) * 60;
  return [h, s, l];
}

const hex = ([r, g, b]: RGB) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Paleta 5 farieb z obrázka (buffer ľubovoľného formátu, ktorý pozná sharp). */
export async function photoPalette(input: Buffer): Promise<string[]> {
  const { data, info } = await sharp(input)
    .resize(64, 64, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // koše: 12 odtieňov × 4 úrovne jasu
  const bins = new Map<string, { sum: RGB; n: number; w: number }>();
  for (let i = 0; i < data.length; i += info.channels) {
    const rgb: RGB = [data[i], data[i + 1], data[i + 2]];
    const [h, s, l] = rgbToHsl(rgb);
    if (s < 0.15 || l < 0.12 || l > 0.85) continue; // sivé, tiene, odlesky
    const key = `${Math.floor(h / 30)}:${Math.floor(l * 4)}`;
    const warm = h >= 10 && h <= 45 ? 1.6 : 1; // drevo býva teplé
    const bin = bins.get(key) ?? { sum: [0, 0, 0] as RGB, n: 0, w: 0 };
    bin.sum[0] += rgb[0];
    bin.sum[1] += rgb[1];
    bin.sum[2] += rgb[2];
    bin.n += 1;
    bin.w += warm * (0.5 + s); // sýtejšie body vážia viac
    bins.set(key, bin);
  }

  const ranked = [...bins.values()]
    .sort((a, b) => b.w - a.w)
    .map((b) => [b.sum[0] / b.n, b.sum[1] / b.n, b.sum[2] / b.n] as RGB);

  const picked: RGB[] = [];
  for (const c of ranked) {
    if (picked.every((p) => dist(p, c) > 38)) picked.push(c);
    if (picked.length === 5) break;
  }

  // doplnenie: tmavšie / svetlejšie varianty prvej farby (alebo tehlovej)
  const base: RGB =
    picked[0] ??
    ([parseInt(FALLBACK_TONE.slice(1, 3), 16), parseInt(FALLBACK_TONE.slice(3, 5), 16), parseInt(FALLBACK_TONE.slice(5, 7), 16)] as RGB);
  if (!picked.length) picked.push(base);
  const factors = [0.7, 1.25, 0.5, 1.45];
  for (const f of factors) {
    if (picked.length === 5) break;
    picked.push(base.map((v) => Math.min(255, v * f)) as RGB);
  }
  return picked.map(hex);
}

/** Platná farba z palety? (#rrggbb) */
export const isHexColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
