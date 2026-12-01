// ============================================================
// lib/author.ts — meno autora diel (prepínač súhlasu)
// ============================================================
// SPEC §14: Matej je na webe uvedený menom → treba jeho súhlas.
// Filip 2026-12-01: súhlas ZATIAĽ NIE JE. Kým ho Filip nepotvrdí,
// meno sa nesmie objaviť na žiadnom novom mieste:
//  - žiadne `creator` / `Person` v JSON-LD (dáta pre vyhľadávače),
//  - žiadne meno v <title> a meta description,
//  - /o-mne pozdraví neutrálne („Ahoj, vitaj.").
//
// Po potvrdení súhlasu stačí zmeniť JEDEN riadok nižšie na `true`.
// (Domovská stránka zobrazuje „Ahoj, som Matej." už od fázy 2 —
// o tom rozhodne Filip samostatne, pozri docs/plans/faza-3.md.)
// ============================================================

export const AUTHOR_NAME_CONFIRMED = false;

/** Meno autora — použiť LEN cez authorName(), nikdy priamo. */
const AUTHOR_NAME = "Matej";

/** Meno autora, alebo null, kým súhlas nie je potvrdený. */
export function authorName(): string | null {
  return AUTHOR_NAME_CONFIRMED ? AUTHOR_NAME : null;
}
