// ============================================================
// app/global-not-found.tsx — 404 pre adresy mimo všetkých routes
// ============================================================
// PREČO tento súbor: koreňový layout je v app/[lang]/layout.tsx
// (kvôli <html lang>) a admin má vlastný. Neexistuje teda jeden
// spoločný layout, do ktorého by sa dala vložiť 404 stránka pre
// úplne neznámu adresu. Next.js na to má global-not-found.tsx —
// vykreslí sa BEZ layoutu, preto si sám importuje štýly a vracia
// celé <html>. Zapína sa cez experimental.globalNotFound v next.config.ts.
//
// Jazyk tu nepoznáme (adresa nepatrí žiadnej route) → slovenčina
// (predvolený jazyk). Odkaz vedie na „/", kde proxy.ts vyberie jazyk
// podľa prehliadača. Vzhľad: Filip 2026-12-01 (fáza 3).
//
// Next.js sem automaticky pridá <meta name="robots" content="noindex">
// a odpoveď má stav 404.
// ============================================================

import type { Metadata } from "next";
import "./globals.css";
import { uncutSans } from "@/lib/fonts";
import sk from "@/dictionaries/sk.json";
import en from "@/dictionaries/en.json";
import NotFoundView from "@/components/notfound/NotFoundView";

const t = sk.notFound;

export const metadata: Metadata = {
  title: `${t.title} — BeliWood`,
};

// Vzhľad rovnaký ako 404 vo vnútri webu (components/notfound/NotFoundView),
// len bez navigácie a pohybu. Jazyk nepoznáme → slovenčina + jedna veta
// po anglicky pre zahraničných návštevníkov.
export default function GlobalNotFound() {
  return (
    <html lang="sk" className={`h-full ${uncutSans.variable}`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">
        <main className="flex-1">
          {/* "/" → proxy.ts presmeruje na jazyk podľa prehliadača */}
          <NotFoundView t={t} homeHref="/" extra={en.notFound} />
        </main>
      </body>
    </html>
  );
}
