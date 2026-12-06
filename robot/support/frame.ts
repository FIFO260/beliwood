// ============================================================
// robot/support/frame.ts — rámovanie fotky podľa SKUTOČNÉHO lib/photoFrame.ts
// ============================================================
// Robot tabuľka (robot/tests/03_framing.robot) nemá vlastnú kópiu pravidiel:
// pošle sem riadky (rozmer fotky, miesto, režim) a tento skript zavolá tie
// isté funkcie ako web (frameRatios + resolveFrame, rovnako ako
// components/ui/Photo.tsx). Ak niekto zmení pravidlá, tabuľka to ukáže.
//
// Vstup:  argv[2] = JSON [{ "width": 600, "height": 1200, "place": "selected", "fit": "auto" }, …]
// Výstup: JSON [{ "phone": {"mode","ratio"}, "desktop": {…}, "shape": "photo"|"place" }, …]
// ============================================================

import { PLACES, frameRatios, resolveFrame, usesPhotoShape, type FitSetting, type PlaceId } from "../../lib/photoFrame";

interface Row {
  width: number;
  height: number;
  place: PlaceId;
  fit: FitSetting;
}

const rows = JSON.parse(process.argv[2] ?? "[]") as Row[];
const out = rows.map((row) => {
  if (!(row.place in PLACES)) throw new Error(`Neznáme miesto: ${row.place}`);
  const photo = { width: row.width, height: row.height, fit: row.fit === "auto" ? null : row.fit };
  const ratios = frameRatios(photo, row.place);
  return {
    // tvar rámu určuje fotka (časová os, karta, galéria, detail na výšku) alebo miesto (pevný rám)
    shape: usesPhotoShape(photo, row.place) ? "photo" : "place",
    phone: { mode: resolveFrame(photo, row.place, ratios.phone).mode, ratio: ratios.phone },
    desktop: { mode: resolveFrame(photo, row.place, ratios.desktop).mode, ratio: ratios.desktop },
  };
});
console.log(JSON.stringify(out));
