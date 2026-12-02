// ============================================================
// lib/salesPhrases.ts — vety, ktoré znejú ako predaj alebo ponuka
// ============================================================
// Web nič nepredáva ani neponúka (CLAUDE.md, SPEC §14): v texte diela
// nesmie byť „možnosť dodať…", „na objednávku", cena, sklad ani
// zákazky. Staré popisy z obchodu také vety obsahovali (napr. pero:
// „Možnosť dodať s kvalitnou náplňou značky Schmidt.").
//
// stripSales() text rozdelí na vety, vety so zakázanou frázou zahodí
// a vráti aj zoznam zahodených viet — volajúci ich vypíše, aby bolo
// vidieť, čo sa odstránilo. Fráza sa hľadá v celej vete, takže sa
// zahodí celá veta, nie len slovo (zvyšok by nedával zmysel).
// ============================================================

/** Zakázané frázy (slovenčina; malé/veľké písmená a diakritika sa neriešia). */
export const SALES_PATTERN = new RegExp(
  [
    "dodať",
    "dodáme",
    "dodanie",
    "dodáv\\w*",
    "objedna\\w*",
    "objednáv\\w*",
    "\\bcen[aoyu]\\b",
    "cenník\\w*",
    "cenov\\w+ ponuk\\w*",
    "skladom",
    "na sklad\\w*",
    "na mieru",
    "na objednávku",
    "zákazk\\w*",
    "predaj\\w*",
    "predám",
    "kúpi\\w*",
    "zakúpi\\w*",
    "ponúk\\w*",
    "poštovn\\w*",
    "doprav\\w*",
    "€",
    "\\beur\\b",
  ].join("|"),
  "i",
);

export interface Stripped {
  clean: string;
  removed: string[];
}

export function stripSales(text: string): Stripped {
  // [veta, medzera po nej, veta, medzera, …] — medzery (aj zalomenia) sa zachovajú
  const parts = text.split(/(?<=[.!?])(\s+)/);
  const kept: string[] = [];
  const removed: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = parts[i];
    const gap = parts[i + 1] ?? "";
    if (sentence.trim() && SALES_PATTERN.test(sentence)) {
      removed.push(sentence.trim());
      continue;
    }
    kept.push(sentence, gap);
  }
  // posledná medzera nepatrí na koniec textu
  return { clean: kept.join("").trim(), removed };
}
