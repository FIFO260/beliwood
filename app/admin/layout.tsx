// ============================================================
// app/admin/layout.tsx — KOREŇOVÝ LAYOUT administrácie
// ============================================================
// Verejný web má koreňový layout v app/[lang]/layout.tsx (kvôli
// správnemu <html lang>). Admin pod [lang] nie je, preto potrebuje
// vlastný koreňový layout s <html> a <body> (Next.js: „multiple root
// layouts"). Admin je len po slovensky → lang="sk".
// ============================================================

import type { Metadata } from "next";
import "../globals.css";
import { uncutSans } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Admin — BeliWood",
  // noindex, nofollow: prihlasovacia stránka administrácie nemá čo
  // hľadať vo výsledkoch vyhľadávania (a neprezrádza, kde je admin).
  robots: { index: false, follow: false },
  // iOS Safari nesmie prepisovať čísla (roky, rozmery) na odkazy — inak
  // nezhoda pri hydratácii (pozri app/[lang]/layout.tsx)
  formatDetection: { telephone: false, date: false, email: false, address: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    // Admin má rovnaké písmo ako verejný web. Témy neprepína, Filip ho
    // používa len sám. data-theme="dark": ostáva v Tmavej téme (nočná +
    // tehlová) ako doteraz — predvolená téma webu je od 2026-12-08
    // Pôvodná (platí bez atribútu), admin nemá hlavičkový skript.
    <html lang="sk" data-theme="dark" className={`h-full ${uncutSans.variable}`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">{children}</body>
    </html>
  );
}
