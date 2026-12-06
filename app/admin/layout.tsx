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
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    // Admin má rovnaké písmo ako verejný web. Témy neprepína — ostáva
    // v predvolenej tmavej (bez data-theme), Filip ho používa len sám.
    <html lang="sk" className={`h-full ${uncutSans.variable}`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">{children}</body>
    </html>
  );
}
