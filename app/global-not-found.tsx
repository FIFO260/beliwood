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
// podľa prehliadača. Vzhľad je dočasný — 404 stránka sa navrhne
// spolu s Filipom vo fáze 6 (SPEC: dizajn plánujeme spolu).
//
// Next.js sem automaticky pridá <meta name="robots" content="noindex">
// a odpoveď má stav 404.
// ============================================================

import type { Metadata } from "next";
import "./globals.css";
import { uncutSans } from "@/lib/fonts";
import Link from "next/link";
import sk from "@/dictionaries/sk.json";

const t = sk.notFound;

export const metadata: Metadata = {
  title: `${t.title} — BeliWood`,
};

export default function GlobalNotFound() {
  return (
    <html lang="sk" className={`h-full ${uncutSans.variable}`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">
        <main className="flex flex-1 flex-col items-center justify-center bg-fg px-6 text-center text-canvas">
          <p className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted">404</p>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">{t.title}</h1>
          <p className="mb-10 text-sm text-fg/70">{t.text}</p>
          {/* "/" → proxy.ts presmeruje na jazyk podľa prehliadača. */}
          <Link href="/" className="text-sm underline underline-offset-4">
            {t.back}
          </Link>
        </main>
      </body>
    </html>
  );
}
