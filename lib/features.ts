// ============================================================
// lib/features.ts — PREPÍNAČE FUNKCIÍ (feature flags)
// ============================================================
// Feature flag = konštanta, ktorá zapína/vypína celú časť webu
// bez toho, aby sme jej kód mazali.
//
// PREČO je predaj vypnutý:
// BeliWood je osobné (hobby) portfólio fyzickej osoby bez živnosti
// a bez IČO. Bez oprávnenia na podnikanie web nesmie nič predávať
// ani ponúkať služby — smie len UKAZOVAŤ tvorbu a dať kontakt na
// všeobecné otázky. Žiadne ceny, košík, „skladom", objednávky,
// „na mieru", „na objednávku", doprava ani cenové ponuky
// (SPEC.md §1 a právny checklist §14).
//
// PREČO kód nemažeme:
// Je to rozhodnutie z SPEC (kód predaja ostáva vypnutý, nie zmazaný).
// Zapnúť ho by sa dalo LEN po zmene právnej situácie (napr. založení
// živnosti) — a aj vtedy treba najprv prejsť SPEC §14, texty
// v slovníkoch (sú zámerne prázdne) a hosting (Vercel Hobby je len
// na nekomerčné použitie).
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
