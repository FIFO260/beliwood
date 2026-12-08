"use client";

// ============================================================
// components/DevLinkCheck.tsx — kontrola čiernych odkazov (LEN vývoj)
// ============================================================
// Pozadie (2026-12-01): v Chrome boli všetky odkazy v tmavej téme
// čierne. Príčina: rozšírenie prehliadača vkladalo vlastný štýl pre <a>
// (mimo vrstiev CSS), ktorý prebil Tailwind. Oprava je v app/globals.css
// (utility mimo @layer + reset „a { color: inherit }").
//
// Tento komponent pri vývoji stráži, aby sa to nevrátilo: po načítaní
// a po každom prepnutí témy skontroluje VIDITEĽNÉ odkazy a ak
// v tmavej téme niektorý vyjde čierny rgb(0, 0, 0), vypíše varovanie.
// V produkcii sa vôbec nevykreslí (podmienka v app/[lang]/layout.tsx).
// ============================================================

import { useEffect } from "react";

function check(reason: string) {
  const html = document.documentElement;
  // v svetlej téme je tmavý text v poriadku; Pôvodná (predvolená, aj bez
  // atribútu) a Tmavá majú tmavé pozadie → tam sa kontroluje
  if (html.dataset.theme === "light") return;
  const black = [...document.querySelectorAll("a")].filter((a) => {
    if (!a.getClientRects().length) return false; // skrytý odkaz
    const cs = getComputedStyle(a);
    return cs.visibility !== "hidden" && cs.color === "rgb(0, 0, 0)";
  });
  if (!black.length) return;
  console.warn(
    `[odkazy] ${black.length} viditeľných odkazov je v tmavej téme čiernych (${reason}).`,
    "Skontroluj: rozšírenie prehliadača (skús anonymné okno), pravidlá pre <a> mimo @layer v app/globals.css.",
    black.slice(0, 5).map((a) => (a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 30)),
  );
}

export default function DevLinkCheck() {
  useEffect(() => {
    // po načítaní (písmo, hydratácia) a po prepnutí témy
    const t = window.setTimeout(() => check("po načítaní"), 1500);
    const mo = new MutationObserver(() => window.setTimeout(() => check("po prepnutí témy"), 300));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.clearTimeout(t);
      mo.disconnect();
    };
  }, []);
  return null;
}
