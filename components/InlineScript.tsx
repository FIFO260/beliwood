"use client";

// ============================================================
// components/InlineScript.tsx — vložený <script>, ktorý beží PRED prvým vykreslením
// ============================================================
// Použitie: hlavičkový skript témy a profilu pohybu (lib/motion.ts →
// HEAD_SCRIPT) v app/[lang]/layout.tsx.
//
// PROBLÉM (Filip 2026-12-07): React 19 vo vývoji hlási chybu
// „Encountered a script tag while rendering React component", keď pri
// vykresľovaní v prehliadači (hydratácia, navigácia bez načítania
// stránky) narazí na <script> — taký skript by aj tak nikdy nespustil.
//
// RIEŠENIE podľa dokumentácie Next.js 16 (node_modules/next/dist/docs/
// 01-app/02-guides/preventing-flash-before-hydration.md, „InlineScript"):
//  - na SERVERI má skript type="text/javascript" → prehliadač ho spustí
//    synchrónne pri čítaní HTML, ešte pred prvým vykreslením (žiadne
//    bliknutie zlej témy),
//  - v PREHLIADAČI ho React vykreslí ako type="text/plain" (nespustiteľný
//    text) → žiadne varovanie; suppressHydrationWarning prijme rozdiel
//    v atribúte type. Preto MUSÍ byť klientsky komponent ("use client"):
//    inak by sa typeof window vyhodnotil len na serveri.
//  - skript zmení len atribúty <html> (data-theme, data-motion,
//    data-intro), ktoré pri navigácii ostávajú → netreba ho spúšťať znova.
// Bez JavaScriptu sa nespustí → tmavá téma, žiadny pohyb (CSS poistka).
//
// CSP (fáza 6): `nonce` sa pošle sem z layoutu (z hlavičky požiadavky).
// ============================================================

export default function InlineScript({ html, nonce }: { html: string; nonce?: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
