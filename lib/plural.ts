// ============================================================
// lib/plural.ts — správny tvar slova podľa počtu (1 kus, 3 kusy, 5 kusov)
// ============================================================
// PREČO nie jednoduché `n === 1 ? … : n < 5 ? … : …`:
//  - pre 0 dá zlý tvar („0 kusy" namiesto „0 kusov"),
//  - poľština má iné pravidlo: 22 → „prace", ale 12 → „prac",
//  - angličtina a nemčina majú len dva tvary.
//
// Intl.PluralRules je zabudované v prehliadači aj v Node.js a pozná
// gramatické pravidlá každého jazyka (podľa štandardu CLDR). Vráti
// kategóriu: "one" (1), "few" (2–4 v sk/pl), "many"/"other" (zvyšok).
// My ju len namapujeme na tri texty zo slovníka: count1 / count2 / count5.
// ============================================================

export interface CountWords {
  count1: string; // tvar pre „one"  (sk: kus)
  count2: string; // tvar pre „few"  (sk: kusy)
  count5: string; // tvar pre ostatné (sk: kusov)
}

export function countWord(n: number, lang: string, words: CountWords): string {
  switch (new Intl.PluralRules(lang).select(n)) {
    case "one":
      return words.count1;
    case "few":
      return words.count2;
    default:
      // "many" (pl: 5+, 12–14…) aj "other" (en/de: 0, 2+; sk: 0, 5+)
      return words.count5;
  }
}

// ── Fáza 3: celá veta s číslom zo slovníka ──────────────────────
// Novšie kľúče (portfolio.count, materials.count) majú pre každú
// kategóriu celý text s {n}, napr. { one: "{n} dielo", few: "{n} diela",
// many: "{n} diela", other: "{n} diel" } — poradie slov v niektorých
// jazykoch sa tak dá zmeniť bez kódu.

export interface PluralForms {
  one: string;
  few: string;
  many: string;
  other: string;
}

export function plural(forms: PluralForms, n: number, lang: string): string {
  const cat = new Intl.PluralRules(lang).select(n) as keyof PluralForms;
  // kategórie „zero" / „two" slovník nemá → „other"
  return (forms[cat] ?? forms.other).replace("{n}", String(n));
}
