// ============================================================
// lib/author.ts — meno autora diel (prepínač súhlasu)
// ============================================================
// SPEC §14: Matej je na webe uvedený menom → treba jeho súhlas.
// Filip 2026-12-01: súhlas ZATIAĽ NIE JE. Kým ho Filip nepotvrdí,
// meno sa nesmie objaviť nikde na webe (ani v HTML):
//  - žiadne `creator` / `Person` v JSON-LD (dáta pre vyhľadávače),
//  - žiadne meno v <title> a meta description,
//  - domov aj /o-mne pozdravia neutrálne („Ahoj, vitaj.") — domovská
//    stránka od 2026-12-02 (Filip).
//
// Po potvrdení súhlasu stačí zmeniť JEDEN riadok nižšie na `true`.
// ============================================================

export const AUTHOR_NAME_CONFIRMED = false;

/** Meno autora — použiť LEN cez authorName(), nikdy priamo. */
const AUTHOR_NAME = "Matej";

/** Meno autora, alebo null, kým súhlas nie je potvrdený. */
export function authorName(): string | null {
  return AUTHOR_NAME_CONFIRMED ? AUTHOR_NAME : null;
}
