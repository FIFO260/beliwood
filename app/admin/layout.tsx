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

export const metadata: Metadata = {
  title: "Admin — BeliWood",
  // noindex, nofollow: prihlasovacia stránka administrácie nemá čo
  // hľadať vo výsledkoch vyhľadávania (a neprezrádza, kde je admin).
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk" className="h-full">
      <body className="min-h-full flex flex-col font-body antialiased">{children}</body>
    </html>
  );
}
