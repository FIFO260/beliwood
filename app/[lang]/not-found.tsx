// ============================================================
// app/[lang]/not-found.tsx — 404 vo vnútri webu (napr. /sk/checkout,
// neexistujúce ID produktu)
// ============================================================
// Keď stránka zavolá notFound(), Next.js vykreslí najbližší
// not-found.tsx — tento, vnútri koreňového layoutu [lang], takže
// návštevník vidí navigáciu aj pätu.
//
// PREČO je text v klientskom komponente:
// not-found.tsx nedostáva `params`, takže na serveri nevieme jazyk.
// Pošleme preto do prehliadača len 4 krátke preklady (nie celé
// slovníky) a jazyk vyberie klientsky komponent z URL cez useParams().
// Vzhľad je dočasný (navrhne sa vo fáze 6).
// ============================================================

import sk from "@/dictionaries/sk.json";
import en from "@/dictionaries/en.json";
import de from "@/dictionaries/de.json";
import pl from "@/dictionaries/pl.json";
import NotFoundContent from "@/components/NotFoundContent";

export default function LangNotFound() {
  return (
    <NotFoundContent
      texts={{ sk: sk.notFound, en: en.notFound, de: de.notFound, pl: pl.notFound }}
    />
  );
}
