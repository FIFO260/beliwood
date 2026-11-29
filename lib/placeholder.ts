// ============================================================
// lib/placeholder.ts — zástupný obrázok
// ============================================================
// PREČO: Na webe nesmú byť cudzie, hotlinkované ani stock fotky
// (autorské práva, klamlivé „toto je naša dielňa"). Kým Filip
// nenahrá vlastné fotky cez admin, všade, kde chýba obrázok,
// sa ukáže tento neutrálny vzor.
//
// Súbor je lokálny (public/placeholder/drevo.svg), takže:
//  - nezávisí od cudzieho servera (hotlink môže kedykoľvek zmiznúť),
//  - názov priečinka „placeholder" ho jednoznačne označuje — dá sa
//    neskôr ľahko vyhľadať a nahradiť.
//
// POZOR: SVG vždy vykresľuj s `unoptimized` (alebo obyčajným <img>).
// Optimalizátor obrázkov v Next.js SVG neoptimalizuje a staršie
// verzie v ňom mali bezpečnostné chyby práve pri SVG.
// ============================================================

export const PLACEHOLDER_IMG = "/placeholder/drevo.svg";

/** Je to zástupný obrázok? (napr. pre `unoptimized` alebo prázdny alt) */
export function isPlaceholder(src: string | null | undefined): boolean {
  return !src || src.startsWith("/placeholder/");
}
