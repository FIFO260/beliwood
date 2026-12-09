// ============================================================
// lib/heroSplit.ts — rozloženie názvu BELIWOOD okolo výrezu na telefóne
// ============================================================
// Filip 2026-12-09 (iPhone 390 px): výrez (pero) prekryl „I" a „W", takže
// názov znel „BEL  VOOD". Na počítači je to v poriadku (názov je široký a
// výrez prekryje len časť). Na telefóne sa názov ROZDELÍ okolo výrezu:
//   BELI | pero | WOOD  — pero prechádza medzerou, písmená sú celé.
// Medzera sa nepočíta ručne: vychádza z NEPRIEHĽADNEJ plochy výrezu vo výške
// názvu (pásy riadkov z PNG, lib/cutoutShape.ts → CutoutBands), takže platí
// pre každú fotku a každú tému (lúka, stôl, izba) aj pre budúce.
//
// Ak sa pero do medzery nezmestí (názov by musel byť menší ako polovicu
// pôvodnej veľkosti), alebo tvar výrezu nepoznáme, použije sa ZÁLOŽNÝ režim
// „front": názov leží PRED perom (pero je za písmenami, všetko čitateľné).
//
// Čisté funkcie bez prehliadača → test: lib/heroSplit.test.ts.
// Použitie: components/home/HomeHero.tsx (len telefón, < 768 px).
// ============================================================

/** Počet pásov (riadkov rovnakej výšky) v tvare výrezu. */
export const BANDS = 96;

/** Tvar výrezu: pre každý pás zhora nadol [najľavejší, najpravejší] podiel
 *  šírky PNG s nepriehľadným pixelom, alebo null (prázdny pás). */
export interface CutoutBands {
  /** šírka / výška PNG */
  aspect: number;
  rows: ([number, number] | null)[];
}

/** Obdĺžnik, ktorý výrez zaberá v ráme hero (px od ľavého horného rohu rámu). */
export interface Box {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

/**
 * Umiestnenie výrezu v ráme — rovnaký výpočet ako `cutoutStyle` v HomeHero
 * (a tak ako ho kreslí prehliadač): fotka vypĺňa rám (object-cover) so šírkou
 * dw = max(šírka rámu, výška rámu × pomer), ohnisko (fx, fy v 0–1) určuje,
 * ktorá časť fotky sa orezáva; poloha a veľkosť výrezu sú v % FOTKY.
 * Bez `pos` (ukážka na vývoj) má výrez rovnaké rozmery ako fotka.
 */
export function cutoutBox(p: {
  frameW: number;
  frameH: number;
  photoAspect: number;
  fx: number;
  fy: number;
  pos: { x: number; y: number; scale: number } | null;
  bandsAspect: number;
}): Box {
  const dw = Math.max(p.frameW, p.frameH * p.photoAspect);
  const dh = dw / p.photoAspect;
  if (!p.pos) return { x0: (p.frameW - dw) * p.fx, y0: (p.frameH - dh) * p.fy, w: dw, h: dh };
  const cx = (p.frameW - dw) * p.fx + (dw * p.pos.x) / 100;
  const cy = (p.frameH - dh) * p.fy + (dh * p.pos.y) / 100;
  const w = (dw * p.pos.scale) / 100;
  const h = w / p.bandsAspect;
  return { x0: cx - w / 2, y0: cy - h / 2, w, h };
}

/**
 * Vodorovný rozsah [ľavý, pravý] nepriehľadnej plochy výrezu vo výškovom
 * páse názvu [y1, y2] (px v ráme), alebo null, keď tam výrez nezasahuje.
 */
export function penExtent(box: Box, bands: CutoutBands, y1: number, y2: number): [number, number] | null {
  const n = bands.rows.length;
  const f1 = Math.max(0, (y1 - box.y0) / box.h);
  const f2 = Math.min(1, (y2 - box.y0) / box.h);
  if (f2 <= 0 || f1 >= 1 || f2 <= f1) return null;
  const i1 = Math.max(0, Math.floor(f1 * n));
  const i2 = Math.min(n - 1, Math.ceil(f2 * n) - 1);
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = i1; i <= i2; i++) {
    const r = bands.rows[i];
    if (!r) continue;
    lo = Math.min(lo, r[0]);
    hi = Math.max(hi, r[1]);
  }
  if (lo === Infinity) return null;
  return [box.x0 + lo * box.w, box.x0 + hi * box.w];
}

/** Okraj rámu, ktorý názov nepresiahne (px). */
export const SIDE_MARGIN = 12;
/** Medzera medzi perom a písmenami (px na každej strane). */
export const PEN_PAD = 10;
/** Najmenšia povolená veľkosť názvu voči pôvodnej; menej → záložný režim. */
export const MIN_RATIO = 0.5;

export type SplitResult =
  /** výrez názvu neprekrýva → bez zmeny */
  | { mode: "none" }
  /** pero je príliš široké / nezmestí sa → názov pred perom */
  | { mode: "front" }
  /** názov rozdelený okolo pera */
  | {
      mode: "split";
      /** nová veľkosť názvu (px; vždy ≤ pôvodná) */
      size: number;
      /** ľavý okraj „BELI" (px od ľavého okraja rámu) */
      left: number;
      /** voľné miesto medzi koncom „BELI" a začiatkom „WOOD" (px) */
      gap: number;
      /** pravý okraj „WOOD" (kam patrí koniec slova „masív"), px od ľavého okraja rámu */
      right: number;
    };

export function computeSplit(p: {
  frameW: number;
  /** pôvodná veľkosť názvu (px) a šírky jeho polovíc pri nej */
  baseSize: number;
  beliW: number;
  woodW: number;
  /** výškový pás názvu v ráme (px) */
  titleTop: number;
  titleHeight: number;
  box: Box;
  bands: CutoutBands;
}): SplitResult {
  const total = p.beliW + p.woodW;
  const titleL = (p.frameW - total) / 2;
  const titleR = titleL + total;
  const beliEm = p.beliW / p.baseSize;
  const woodEm = p.woodW / p.baseSize;
  const extentFor = (size: number) =>
    penExtent(p.box, p.bands, p.titleTop, p.titleTop + (p.titleHeight * size) / p.baseSize);

  // pero vo výške názvu nie je, alebo je mimo písmen → nič nemeníme
  let pen = extentFor(p.baseSize);
  if (!pen || pen[1] <= titleL || pen[0] >= titleR) return { mode: "none" };

  // Pero je naklonené: menší názov zaberá KRATŠÍ výškový pás, takže prekrýva
  // užší kúsok pera → zmestí sa väčší. Veľkosť sa preto dopočíta opakovane
  // (pás sa zmenšuje, veľkosť len rastie k pevnému bodu; 4 kroky stačia).
  let size = p.baseSize;
  for (let i = 0; i < 4; i++) {
    const leftSpace = pen[0] - PEN_PAD - SIDE_MARGIN;
    const rightSpace = p.frameW - SIDE_MARGIN - (pen[1] + PEN_PAD);
    if (leftSpace <= 0 || rightSpace <= 0) return { mode: "front" };
    const next = Math.min(p.baseSize, leftSpace / beliEm, rightSpace / woodEm);
    if (next < p.baseSize * MIN_RATIO) return { mode: "front" };
    const again = extentFor(next);
    if (!again) break;
    // len ak sa pás zúžil (veľkosť môže len rásť); inak ostaň pri bezpečnej hodnote
    const grows = next > size + 0.01;
    size = next;
    pen = again;
    if (!grows) break;
  }
  // záverečná kontrola s konečným pásom: ak by sa už nezmestil, záložný režim
  const finalLeft = pen[0] - PEN_PAD - SIDE_MARGIN;
  const finalRight = p.frameW - SIDE_MARGIN - (pen[1] + PEN_PAD);
  if (finalLeft < beliEm * size - 0.01 || finalRight < woodEm * size - 0.01) {
    size = Math.min(finalLeft / beliEm, finalRight / woodEm);
    if (size < p.baseSize * MIN_RATIO) return { mode: "front" };
  }

  const right = pen[1] + PEN_PAD;
  return {
    mode: "split",
    size,
    left: pen[0] - PEN_PAD - beliEm * size,
    gap: pen[1] + PEN_PAD - (pen[0] - PEN_PAD),
    right: right + woodEm * size,
  };
}
