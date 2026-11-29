import type { Metadata } from "next";
import "./globals.css";

// Spoločné metadáta pre všetky stránky (kým fáza 6 nedoplní vlastný
// <title> a description pre každú stránku a jazyk).
// PREČO zmena: pôvodný popis začínal „Predaj masívneho dreva…".
// Web nesmie nič predávať — a to platí aj pre text, ktorý vidí Google
// vo výsledkoch vyhľadávania, nielen pre viditeľnú stránku.
export const metadata: Metadata = {
  title: "BeliWood — Ručná práca z masívneho dreva",
  description: "BeliWood — ukážky ručnej práce z masívneho dreva: nábytok, drobné predmety a materiály.",
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk" className="h-full" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col font-body antialiased">
        {children}
      </body>
    </html>
  );
}
