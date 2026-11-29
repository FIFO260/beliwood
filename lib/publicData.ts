// ============================================================
// lib/publicData.ts — dáta pre verejné stránky bez predajných údajov
// ============================================================
// PREČO: Verejné stránky posielajú produkty a drevo do klientskych
// komponentov. Next.js tieto props zapíše do HTML (RSC payload),
// takže aj keď sa cena nevykreslí, v zdrojovom kóde stránky by bolo
// napr. "price":890 alebo "inStock":false. Web nesmie predávať —
// ani skryto v HTML (SPEC §12).
//
// Riešenie: pred odovzdaním klientovi predajné polia „vynulujeme".
// Robíme to na úrovni stránok, NIE v lib/db.ts — admin tie isté
// funkcie (getProducts…) potrebuje so skutočnými hodnotami, inak by
// pri uložení prepísal cenu nulou.
//
// Dočasné riešenie pre fázu 0: typy Product/WoodProduct cenu stále
// vyžadujú, preto 0 / "" / true namiesto vynechania poľa. Vo fáze 3
// dostanú verejné stránky vlastné typy bez týchto polí.
// ============================================================

import { SALES_ENABLED } from "./features";
import type { Product } from "./products";
import type { WoodProduct } from "./wood";

/** Produkt bez ceny a skladového kódu (SKU). */
export function publicProduct(p: Product): Product {
  return SALES_ENABLED ? p : { ...p, price: 0, sku: "" };
}

/** Drevo bez ceny a informácie o sklade. */
export function publicWood(w: WoodProduct): WoodProduct {
  // inStock: true = neutrálna hodnota (nič sa nezašedí ani neoznačí).
  return SALES_ENABLED ? w : { ...w, price: 0, inStock: true };
}

export const publicProducts = (list: Product[]) => list.map(publicProduct);
export const publicWoodList = (list: WoodProduct[]) => list.map(publicWood);
