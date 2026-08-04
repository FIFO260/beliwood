// ============================================================
// lib/adminValidation.ts — server-side validácia admin vstupov
// ============================================================
// Predtým sa validovalo len v prehliadači (app/admin/page.tsx —
// napr. že SKU má aspoň 8 znakov, cena je väčšia ako 0). API
// routes mali len kontrolu prihlásenia a inak zobrali telo
// requestu presne tak, ako prišlo.
//
// Keďže admin cookie sa dá poslať aj mimo formulára (napr. cez
// priamy request), a frontend validáciu je ľahké obísť alebo
// v nej urobiť chybu, tieto funkcie overia tie isté pravidlá
// ešte raz — nezávisle od toho, čo robí prehliadač.
//
// Vracajú buď text chyby (string), alebo null ak je všetko v poriadku.

import type { Category } from "./products";
import type { WoodSpecies, WoodSurface, WoodState, WoodCategory } from "./wood";

const PRODUCT_CATEGORIES: Category[] = ["nábytok", "doplnky", "kuchyňa"];
const WOOD_SPECIES: WoodSpecies[] = [
  "Dub", "Buk", "Čerešňa", "Orech", "Orech americký", "Dub bahenný", "Suar", "Oliva",
];
const WOOD_SURFACES: WoodSurface[] = ["Bez povrchovej úpravy", "Zrovnané na CNC"];
const WOOD_STATES: WoodState[] = ["Čerstvé", "Vzduchosuché", "Sušené v sušičke"];
const WOOD_CATEGORIES: WoodCategory[] = [
  "hodiny", "stoly", "konferencny-stol", "postele", "kniznice",
  "doska-umyvadlo", "forsty", "monolity", "hranoly", "priecne-rezy", "korene", "atyp",
];

const str = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max ? v.trim() : null;

export function validateProductInput(body: Record<string, unknown>): string | null {
  if (!str(body.name, 200)) return "Vyplňte názov produktu";
  const sku = typeof body.sku === "string" ? body.sku.trim() : "";
  if (sku.length < 8 || sku.length > 20 || !/^[A-Z0-9]+$/i.test(sku)) {
    return "Kód produktu (SKU) musí mať 8–20 znakov (písmená a číslice)";
  }
  if (typeof body.price !== "number" || !(body.price > 0) || body.price > 1_000_000) {
    return "Cena musí byť väčšia ako 0";
  }
  if (typeof body.category !== "string" || !PRODUCT_CATEGORIES.includes(body.category as Category)) {
    return "Neplatná kategória";
  }
  if (!str(body.material, 200)) return "Vyplňte materiál";
  if (!str(body.dimensions, 100)) return "Vyplňte rozmery";
  if (typeof body.description !== "string" || body.description.length > 5000) return "Neplatný popis";
  if (typeof body.img !== "string" || body.img.length > 500) return "Neplatný obrázok";
  return null;
}

export function validateWoodInput(body: Record<string, unknown>): string | null {
  if (!str(body.label, 200)) return "Vyplňte názov / popis";
  if (typeof body.price !== "number" || !(body.price > 0) || body.price > 1_000_000) {
    return "Cena musí byť väčšia ako 0";
  }
  if (typeof body.species !== "string" || !WOOD_SPECIES.includes(body.species as WoodSpecies)) {
    return "Neplatný druh dreva";
  }
  if (typeof body.surface !== "string" || !WOOD_SURFACES.includes(body.surface as WoodSurface)) {
    return "Neplatný povrch";
  }
  if (typeof body.state !== "string" || !WOOD_STATES.includes(body.state as WoodState)) {
    return "Neplatný stav";
  }
  if (typeof body.category !== "string" || !WOOD_CATEGORIES.includes(body.category as WoodCategory)) {
    return "Neplatná kategória";
  }
  for (const field of ["thickness", "width", "length", "moisture"] as const) {
    const v = body[field];
    if (typeof v !== "number" || v < 0 || v > 100_000) return `Neplatná hodnota poľa "${field}"`;
  }
  if (typeof body.inStock !== "boolean") return "Neplatná hodnota skladom/vypredané";
  if (typeof body.naturalEdge !== "boolean") return "Neplatná hodnota živá hrana";
  if (typeof body.description !== "string" || body.description.length > 5000) return "Neplatný popis";
  if (typeof body.img !== "string" || body.img.length > 500) return "Neplatný obrázok";
  return null;
}

export function validatePortfolioInput(body: Record<string, unknown>): string | null {
  if (!str(body.name, 200)) return "Vyplňte názov projektu";
  if (!str(body.category, 100)) return "Vyplňte kategóriu";
  if (!str(body.woodSpecies, 100)) return "Vyplňte druh dreva";
  if (
    typeof body.year !== "number" ||
    !Number.isInteger(body.year) ||
    body.year < 1900 ||
    body.year > new Date().getFullYear() + 1
  ) {
    return "Neplatný rok";
  }
  if (typeof body.description !== "string" || body.description.length > 5000) return "Neplatný popis";
  if (typeof body.img !== "string" || body.img.length > 500) return "Neplatný obrázok";
  if (body.featured !== undefined && typeof body.featured !== "boolean") return "Neplatná hodnota featured";
  return null;
}
