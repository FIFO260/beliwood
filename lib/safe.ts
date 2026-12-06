// ============================================================
// lib/safe.ts — volanie databázy so zálohou (SPEC §9)
// ============================================================
// PROBLÉM: getPortfolioItems / getWoodProducts (lib/db.ts) pri výpadku
// databázy (Neon cold start, sieť) vyhodia výnimku → stránka by
// skončila chybou 500.
//
// RIEŠENIE: stránky ich volajú cez safe(). Pri chybe sa vypíše JEDEN
// riadok do logu servera a vráti sa záloha (napr. prázdny zoznam).
// Výsledok nesie aj príznak `failed`, aby stránka vedela ukázať
// pokojnú poznámku „nepodarilo sa načítať" namiesto „nič tu nie je"
// (to sú dve rozdielne veci a návštevník ich nemá zamieňať).
//
// Funkcie v lib/db.ts ostávajú zámerne „hádzajúce" — admin (fáza 4)
// chybu potrebuje vidieť, nie ju ticho prehltnúť.
// ============================================================

export interface SafeResult<T> {
  data: T;
  /** true = volanie zlyhalo a `data` je záloha */
  failed: boolean;
}

export async function safeResult<T>(fn: () => Promise<T>, fallback: T, label: string): Promise<SafeResult<T>> {
  try {
    return { data: await fn(), failed: false };
  } catch (e) {
    // len správa, nie celý stack — log ostane čitateľný
    console.error(`[db] ${label} zlyhala, používam zálohu:`, e instanceof Error ? e.message : e);
    return { data: fallback, failed: true };
  }
}

/** Skratka, keď stránku nezaujíma, či išlo o zálohu. */
export async function safe<T>(fn: () => Promise<T>, fallback: T, label: string): Promise<T> {
  return (await safeResult(fn, fallback, label)).data;
}
