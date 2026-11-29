// ============================================================
// lib/features.ts — PREPÍNAČE FUNKCIÍ (feature flags)
// ============================================================
// Feature flag = konštanta, ktorá zapína/vypína celú časť webu
// bez toho, aby sme jej kód mazali.
//
// PREČO je predaj vypnutý:
// Živnosť nepovoľuje predávať tovar. Web preto smie len UKAZOVAŤ
// tvorbu (portfólio) a umožniť kontakt — žiadne ceny, košík,
// „skladom", objednávky ani objednávkový formulár (pozri SPEC.md §1).
//
// PREČO kód nemažeme:
// Ak sa raz zmení oprávnenie (iná živnosť, s.r.o.), stačí flag
// prepnúť a doladiť — netreba písať košík a objednávky odznova.
//
// PREČO obyčajná konštanta a nie premenná prostredia (env):
// Ide o právnu povinnosť, nie o nastavenie. Keby to bola env
// premenná, stačil by jeden preklep vo Verceli a web by začal
// „predávať". Zmena konštanty musí prejsť cez kód, review a commit.
// `as const` / typ `false` zároveň umožní bundleru vyhodiť mŕtvy
// kód (if (SALES_ENABLED) {...}) z výsledného JavaScriptu.
// ============================================================

/** Predaj (ceny, košík, sklad, objednávky). Musí ostať `false`. */
export const SALES_ENABLED = false as boolean;
