// ============================================================
// app/dev/layout.tsx — koreňový layout vývojárskych stránok
// ============================================================
// Len pre `next dev` (každá stránka v app/dev si sama kontroluje
// NODE_ENV a v produkcii/preview vráti 404). Rovnaké písmo a farby
// ako zvyšok webu, tmavá téma.
// ============================================================

import type { Metadata } from "next";
import "../globals.css";
import { uncutSans } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Vývoj — BeliWood",
  robots: { index: false, follow: false },
};

export default function DevLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk" className={`h-full ${uncutSans.variable}`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">{children}</body>
    </html>
  );
}
