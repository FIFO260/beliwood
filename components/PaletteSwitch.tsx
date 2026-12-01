"use client";

// ============================================================
// components/PaletteSwitch.tsx — DOČASNÝ prepínač palety (len pre Filipa)
// ============================================================
// Filip vyberie paletu po porovnaní naživo (docs/ref/koncept-redizajn.md
// → Farby): Pôvodná (ink / linen / lime / rose) vs. Nová (čierna +
// tehlová). Prepína atribút <html data-palette="original"> — farby
// sú v app/globals.css (blok 1c). Kombinuje sa s Témou (tmavá/svetlá)
// a Pohybom, takže sa dajú vyskúšať všetky kombinácie.
//
// PO ROZHODNUTÍ: zmazať tento súbor, jeho použitie v app/[lang]/
// layout.tsx, blok 1c v globals.css, PALETTE_KEY v lib/motion.ts
// a texty ui.palette* v slovníkoch.
// ============================================================

import { useSyncExternalStore } from "react";
import { PALETTE_KEY } from "@/lib/motion";

const listeners = new Set<() => void>();
const read = () => (document.documentElement.dataset.palette === "original" ? "original" : "new");

interface T {
  palette: string;
  paletteOriginal: string;
  paletteNew: string;
}

export default function PaletteSwitch({ t }: { t: T }) {
  const palette = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    read,
    () => "new" as const,
  );

  const set = (next: "original" | "new") => {
    const html = document.documentElement;
    if (next === "original") html.setAttribute("data-palette", "original");
    else html.removeAttribute("data-palette");
    try {
      window.localStorage.setItem(PALETTE_KEY, next);
    } catch {}
    listeners.forEach((fn) => fn());
  };

  const option = (value: "original" | "new", label: string) => (
    <button
      type="button"
      aria-pressed={palette === value}
      onClick={() => set(value)}
      className={`rounded-full px-3 py-1.5 transition-surface ${
        palette === value ? "bg-fg text-canvas" : "text-fg hover:bg-fg/10"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      role="group"
      aria-label={t.palette}
      className="fixed top-[var(--nav-h)] right-gutter z-50 flex md:top-auto md:right-auto md:bottom-4 md:left-1/2 md:-translate-x-1/2 items-center gap-3 rounded-full border border-line bg-canvas/85 py-1 pr-1 pl-1 backdrop-blur-md md:pl-4 text-label"
    >
      {/* na mobile len tlačidlá (popis je pre čítačku cez aria-label) */}
      <span className="hidden text-muted md:inline">{t.palette}</span>
      <span className="flex">
        {option("original", t.paletteOriginal)}
        {option("new", t.paletteNew)}
      </span>
    </div>
  );
}
