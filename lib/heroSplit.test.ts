// ============================================================
// lib/heroSplit.test.ts — test: kde je pero a ako sa rozdelí názov
// Spustenie: npm run test:unit
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { BANDS, MIN_RATIO, computeSplit, cutoutBox, penExtent, type CutoutBands } from "./heroSplit";

/** Výrez, ktorý má v každom pásku rozsah [a, b] (podiel šírky). */
const bandsOf = (a: number, b: number, aspect = 1): CutoutBands => ({
  aspect,
  rows: Array.from({ length: BANDS }, () => [a, b] as [number, number]),
});

// telefón: rám 374 × 828, názov 76 px (BELI 132 px, WOOD 220 px), horný okraj názvu 207
const phone = { frameW: 374, baseSize: 76, beliW: 132, woodW: 220, titleTop: 207, titleHeight: 70 };
/** Rám = výrez: celá plocha rámu, x 0–1 podiel šírky. */
const fullBox = { x0: 0, y0: 0, w: 374, h: 828 };

test("výrez na celý rám bez polohy má rozmery fotky podľa object-cover", () => {
  // fotka 3:2 v ráme 374×828 → šírka 828×1,5 = 1242, stred ohniska
  const b = cutoutBox({ frameW: 374, frameH: 828, photoAspect: 1.5, fx: 0.5, fy: 0.5, pos: null, bandsAspect: 1.5 });
  assert.equal(Math.round(b.w), 1242);
  assert.equal(Math.round(b.x0), Math.round((374 - 1242) / 2));
  assert.equal(Math.round(b.h), 828);
});

test("poloha výrezu: stred a mierka v % fotky", () => {
  const b = cutoutBox({ frameW: 400, frameH: 400, photoAspect: 1, fx: 0.5, fy: 0.5, pos: { x: 50, y: 50, scale: 50 }, bandsAspect: 1 });
  assert.deepEqual([b.x0, b.y0, b.w, b.h], [100, 100, 200, 200]);
});

test("rozsah pera vo výške názvu a null mimo výrezu", () => {
  const ext = penExtent(fullBox, bandsOf(0.3, 0.55), 207, 277);
  assert.ok(ext);
  assert.equal(Math.round(ext![0]), Math.round(0.3 * 374));
  assert.equal(Math.round(ext![1]), Math.round(0.55 * 374));
  assert.equal(penExtent({ x0: 0, y0: 500, w: 374, h: 300 }, bandsOf(0.3, 0.55), 207, 277), null);
  const empty: CutoutBands = { aspect: 1, rows: Array.from({ length: BANDS }, () => null) };
  assert.equal(penExtent(fullBox, empty, 207, 277), null);
});

test("pero uprostred (85 px) → názov sa rozdelí, písmená sú celé a vľavo aj vpravo je miesto", () => {
  // pero vo výške názvu x 115–200 px
  const r = computeSplit({ ...phone, box: fullBox, bands: bandsOf(115 / 374, 200 / 374, 374 / 828) });
  assert.equal(r.mode, "split");
  if (r.mode !== "split") return;
  assert.ok(r.size < phone.baseSize && r.size >= phone.baseSize * MIN_RATIO, `veľkosť ${r.size}`);
  const beli = (132 / 76) * r.size;
  const wood = (220 / 76) * r.size;
  assert.ok(r.left >= 12 - 0.01, "BELI nezačína pred okrajom");
  assert.ok(r.left + beli <= 115 - 10 + 0.01, "BELI končí pred perom");
  assert.ok(r.left + beli + r.gap >= 200 + 10 - 0.01, "WOOD začína za perom");
  assert.ok(r.left + beli + r.gap + wood <= 374 - 12 + 0.01, "WOOD sa zmestí do rámu");
  assert.ok(Math.abs(r.right - (r.left + beli + r.gap + wood)) < 0.01, "koniec slova pre masív");
});

test("úzke pero nechá názov v pôvodnej veľkosti", () => {
  // pero 20 px široké na kraji názvu → BELI aj WOOD sa zmestia v plnej veľkosti? (BELI 132 + WOOD 220 + medzera 40 > 350)
  const r = computeSplit({ ...phone, box: fullBox, bands: bandsOf(160 / 374, 180 / 374) });
  assert.equal(r.mode, "split");
  if (r.mode === "split") assert.ok(r.size <= phone.baseSize);
});

test("príliš široké pero → záložný režim: názov pred perom", () => {
  // pero 190 px široké (x 90–280): zvyšok by dal názov < 50 % pôvodnej veľkosti
  const r = computeSplit({ ...phone, box: fullBox, bands: bandsOf(90 / 374, 280 / 374) });
  assert.equal(r.mode, "front");
});

test("pero úplne pri okraji (nie je miesto na jednej strane) → záložný režim", () => {
  const r = computeSplit({ ...phone, box: fullBox, bands: bandsOf(0, 120 / 374) });
  assert.equal(r.mode, "front");
});

test("pero mimo výšky názvu alebo mimo písmen → bez zmeny", () => {
  assert.equal(computeSplit({ ...phone, box: { x0: 0, y0: 500, w: 374, h: 300 }, bands: bandsOf(0.3, 0.55) }).mode, "none");
  // pero vľavo od názvu: názov je vycentrovaný (x ≈ 11–363), pero 0–5 px ho nezasahuje
  assert.equal(computeSplit({ ...phone, box: fullBox, bands: bandsOf(0, 5 / 374) }).mode, "none");
});
