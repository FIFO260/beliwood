// ============================================================
// lib/cutoutShape.test.ts — test: tvar výrezu z priehľadného obrázka
// Spustenie: npm run test:unit
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { bandsFromRgba } from "./cutoutShape";

/** RGBA obrázok width × height, nepriehľadný obdĺžnik [x1,x2)×[y1,y2). */
function rect(width: number, height: number, x1: number, x2: number, y1: number, y2: number, speckle = false) {
  const d = new Uint8Array(width * height * 4);
  for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) d[(y * width + x) * 4 + 3] = 255;
  if (speckle) d[(0 * width + (width - 1)) * 4 + 3] = 255; // osamelá bodka v rohu
  return d;
}

test("obdĺžnik 25–50 % šírky v hornej polovici", () => {
  const d = rect(100, 100, 25, 50, 0, 50);
  const b = bandsFromRgba(d, 100, 100, 10);
  assert.equal(b.aspect, 1);
  assert.deepEqual(b.rows[0], [0.25, 0.5]);
  assert.deepEqual(b.rows[4], [0.25, 0.5]);
  assert.equal(b.rows[5], null);
  assert.equal(b.rows[9], null);
});

test("osamelá bodka okolo výrezu tvar nerozšíri", () => {
  const d = rect(100, 100, 25, 50, 0, 50, true);
  const b = bandsFromRgba(d, 100, 100, 10);
  // bodka je 1 pixel → v páse (10 riadkov) ju stĺpec nepočíta (potrebné ≥ 2 pixely)
  assert.deepEqual(b.rows[0], [0.25, 0.5]);
});

test("tvar zo skutočného PNG (sharp) ostane po zmenšení rovnaký", async () => {
  // 400×200 priehľadné, nepriehľadný pruh x 100–160 (25–40 %), celá výška
  const png = await sharp({ create: { width: 400, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: { create: { width: 60, height: 200, channels: 4, background: { r: 200, g: 50, b: 50, alpha: 1 } } }, left: 100, top: 0 }])
    .png()
    .toBuffer();
  const { data, info } = await sharp(png).ensureAlpha().resize({ width: 240 }).raw().toBuffer({ resolveWithObject: true });
  const b = bandsFromRgba(data, info.width, info.height);
  assert.ok(Math.abs(b.aspect - 2) < 0.02);
  const mid = b.rows[48]!;
  assert.ok(mid && Math.abs(mid[0] - 0.25) < 0.02 && Math.abs(mid[1] - 0.4) < 0.02, JSON.stringify(mid));
});
