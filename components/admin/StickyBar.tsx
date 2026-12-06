"use client";

// ============================================================
// components/admin/StickyBar.tsx — spodná lišta editora
// ============================================================
// Vlastný súbor s "use client": ui.tsx importujú aj serverové stránky
// adminu a useEffect tam byť nesmie.
// ============================================================

import { useEffect, useRef } from "react";
/**
 * Spodná lišta editora (Uložiť / Zverejniť / Skryť) — prilepená dole,
 * na mobile nad navigáciou.
 *
 * PREČO meranie (Filip 2026-12-06): lišta prekrývala obsah (ohnisko,
 * náhľad). Jej skutočnú výšku (mení sa, keď sa zobrazí hlásenie)
 * zapíšeme do CSS premennej --admin-bar-h na <html>. globals.css z nej
 * počíta scroll-padding-bottom → prvok, na ktorý sa skočí klávesnicou
 * alebo kotvou, skončí NAD lištou;
 * a <main> dostane dole voľné miesto rovnako vysoké ako lišta
 * (+ bezpečná zóna telefónu), aby sa koniec editora dal vysunúť nad ňu.
 */
export default function StickyBar({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--admin-bar-h", `${Math.ceil(el.offsetHeight)}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--admin-bar-h");
    };
  }, []);
  return (
    <div
      ref={ref}
      data-admin-bar
      className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur-md md:bottom-0 md:mx-0 md:rounded-md md:border"
    >
      {children}
    </div>
  );
}
