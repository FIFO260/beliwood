"use client";

// ============================================================
// components/fx/MotionProvider.tsx — profil pohybu pre celý web
// ============================================================
// Drží aktuálny profil (full / lite / reduced, pozri lib/motion.ts)
// a dáva ho komponentom cez hook useMotion(). Komponent s animáciou
// má profil v závislostiach svojho efektu → keď sa profil zmení
// (návštevník prepne Motion, otočí telefón, zapne „obmedziť pohyb"),
// efekt sa zruší a spustí znova v novom režime.
//
// PREČO Provider a nie každý komponent sám: prepínač Motion musí
// zmeniť správanie VŠETKÝCH animácií naraz a jednotne.
// ============================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  type MotionProfile,
  FPS_KEY,
  currentProfile,
  detectProfile,
  probeLowFps,
  writePref,
} from "@/lib/motion";
import { gsap, ScrollTrigger, setupGsap } from "./gsap";

interface MotionContextValue {
  /** Aktuálny profil — podľa neho komponent volí efekty. */
  profile: MotionProfile;
  /** Je Motion zapnutý? (pre prepínač — reduced = vypnutý) */
  enabled: boolean;
  /** Prepnutie z UI (prepínač Motion); voľba sa uloží do localStorage. */
  setEnabled: (on: boolean) => void;
}

const MotionContext = createContext<MotionContextValue>({
  // Pred hydratáciou a bez Providera: najbezpečnejší režim.
  profile: "reduced",
  enabled: false,
  setEnabled: () => {},
});

export const useMotion = () => useContext(MotionContext);

/**
 * Okamžite dokončí všetky rozbehnuté a čakajúce animácie a zruší
 * scroll triggery. PREČO nie len „zrušiť": animácia typu gsap.from()
 * začína v skrytom stave (napr. text pod maskou). Keby sme ju len
 * zastavili, obsah by ostal skrytý. progress(1) ho posunie do
 * konečného (viditeľného) stavu.
 */
function settleAllMotion() {
  ScrollTrigger.getAll().forEach((st) => {
    st.animation?.progress(1);
    st.kill();
  });
  gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.progress(1));
}

// ── Malý „obchod" (store) s profilom ─────────────────────────────
// Zdroj pravdy je atribút <html data-motion> (nastaví ho už hlavičkový
// skript). React ho číta cez useSyncExternalStore — oficiálny spôsob,
// ako napojiť komponent na hodnotu mimo Reactu:
//  - na serveri a počas hydratácie vráti "reduced" (getServerSnapshot),
//    takže HTML zo servera a prvé vykreslenie v prehliadači sa zhodujú,
//  - hneď po hydratácii prečíta skutočný profil z <html>.
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const serverSnapshot = (): MotionProfile => "reduced";

/** Zapíše profil na <html> a upovedomí komponenty. Pri prechode do
 *  reduced najprv dokončí všetko, čo práve beží. */
function apply(next: MotionProfile) {
  document.documentElement.dataset.motion = next;
  if (next === "reduced") settleAllMotion();
  listeners.forEach((fn) => fn());
}

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  const profile = useSyncExternalStore(subscribe, currentProfile, serverSnapshot);

  useEffect(() => {
    setupGsap();

    // 1) jednorazové meranie FPS (len ak by sme bežali naplno)
    let cancelled = false;
    let measured = false;
    try {
      measured = window.sessionStorage.getItem(FPS_KEY) !== null;
    } catch {}
    if (!measured && currentProfile() === "full") {
      probeLowFps().then((low) => {
        if (cancelled) return;
        try {
          window.sessionStorage.setItem(FPS_KEY, low ? "1" : "0");
        } catch {}
        if (low) apply(detectProfile());
      });
    }

    // 2) sleduj zmeny prostredia: systémové „obmedziť pohyb",
    //    typ ukazovateľa (pripojená myš / tablet), šírka okna
    const queries = [
      window.matchMedia("(prefers-reduced-motion: reduce)"),
      window.matchMedia("(pointer: coarse)"),
      window.matchMedia("(min-width: 768px)"),
    ];
    const onChange = () => {
      const next = detectProfile();
      if (next !== currentProfile()) apply(next);
    };
    queries.forEach((q) => q.addEventListener("change", onChange));
    return () => {
      cancelled = true;
      queries.forEach((q) => q.removeEventListener("change", onChange));
    };
  }, []);

  const setEnabled = useCallback((on: boolean) => {
    writePref(on ? "on" : "off");
    apply(detectProfile());
  }, []);

  const value = useMemo(
    () => ({ profile, enabled: profile !== "reduced", setEnabled }),
    [profile, setEnabled],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
