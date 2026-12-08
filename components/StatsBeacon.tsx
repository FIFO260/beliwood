"use client";

// ============================================================
// components/StatsBeacon.tsx — odošle jedno zobrazenie stránky (fáza 5)
// ============================================================
// Po načítaní stránky a pri každom prechode na inú stránku pošle
// navigator.sendBeacon('/api/track', { path, lang }) — cesta BEZ jazyka.
// Neposiela nič o návštevníkovi, nenastavuje cookies a nič si neukladá.
// Kto nemá zapnutý JS, sa nepočíta (stránka mu funguje normálne).
//
// Nepočíta sa:
//  - zariadenie, ktoré má v admine (Účet) zapnuté „Nepočítať toto
//    zariadenie" (localStorage bw-no-stats — číta sa len tu, nikdy
//    sa neposiela),
//  - stránka vykreslená vopred (prerender), kým ju človek neotvorí.
// Prihláseného admina a roboty (aj automatizované prehliadače — HeadlessChrome
// atď.) vyradí server (app/api/track); klient preto neháda, kto je robot.
// ============================================================

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export const NO_STATS_KEY = "bw-no-stats";

// Posledný odoslaný jazyk+cesta v tomto okne prehliadača. React v `next dev`
// (Strict Mode) spustí effect dvakrát; bez tejto poistky by sa jedno
// zobrazenie započítalo 2×. A→B→A sa počíta normálne (medzi nimi je B).
let lastSent: string | null = null;

function send(path: string, lang: string) {
  const key = `${lang}${path}`; // zmena jazyka na tej istej stránke je nové zobrazenie
  if (lastSent === key) return;
  try {
    if (localStorage.getItem(NO_STATS_KEY) === "1") return;
  } catch {
    // localStorage nie je dostupný (súkromné okno) → počítame ďalej
  }
  lastSent = key;
  const body = JSON.stringify({ path, lang });
  // Blob s typom text/plain: „jednoduchá" požiadavka bez preflightu
  if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }))) {
    fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
  }
}

export default function StatsBeacon({ lang }: { lang: string }) {
  const pathname = usePathname();

  useEffect(() => {
    // /sk/portfolio/12 → /portfolio/12 ; /sk → /
    const rest = pathname.replace(new RegExp(`^/${lang}(?=/|$)`), "") || "/";
    // stránka vykreslená vopred sa počíta až pri skutočnom otvorení
    if ((document as Document & { prerendering?: boolean }).prerendering) {
      const onActivate = () => send(rest, lang);
      document.addEventListener("prerenderingchange", onActivate, { once: true });
      return () => document.removeEventListener("prerenderingchange", onActivate);
    }
    send(rest, lang);
  }, [pathname, lang]);

  return null;
}
