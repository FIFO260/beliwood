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

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import {
  type MotionProfile,
  FPS_KEY,
  currentProfile,
  detectProfile,
  probeLowFps,
  readPref,
  weakReasons,
  writePref,
  restoreHtmlAttributes,
} from "@/lib/motion";

/** Len pri vývoji: vypíše do konzoly, prečo vyšiel daný profil. */
function logProfile(where: string, extra?: string) {
  if (process.env.NODE_ENV !== "development") return;
  const reasons = weakReasons();
  const osReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pref = readPref();
  const profile = currentProfile();
  // Dôvod ako čitateľný text (nie zbalený Object v konzole).
  // Pozn.: WebGL profil NEOVPLYVŇUJE — týka sa len čiarového pozadia kontaktu.
  const why =
    profile === "reduced"
      ? pref === "off"
        ? "Pohyb vypnutý prepínačom"
        : "systém: obmedziť pohyb"
      : profile === "lite"
        ? `slabšie zariadenie / okno: ${reasons.join(", ")}`
        : "všetko v poriadku";
  console.info(`[pohyb] ${where}: profil "${profile}" — dôvod: ${why}${extra ? ` (meranie: ${extra})` : ""}${pref ? ` · voľba Motion: ${pref}` : ""}${osReduce && pref === "on" ? " · systém žiada obmedziť pohyb, ale Motion je zapnutý" : ""}`);
}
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

  // Po KAŽDOM vykreslení (pred prekreslením obrazovky): ak React pri
  // prepnutí jazyka vykreslil <html> nanovo a zmazal data-theme /
  // data-motion, vrátiť ich (lib/motion.ts → restoreHtmlAttributes).
  // Lacné: dve čítania atribútov. Bez závislostí zámerne — rodičovský
  // layout sa pri navigácii prekreslí a s ním aj tento komponent.
  useLayoutEffect(() => {
    if (restoreHtmlAttributes()) listeners.forEach((fn) => fn());
  });

  useEffect(() => {
    setupGsap();

    logProfile("štart");

    // 1) jednorazové meranie FPS (len ak by sme bežali naplno a len
    //    vo viditeľnej karte — inak počká, kým sa karta ukáže)
    let cancelled = false;
    let measured = false;
    try {
      // staré hodnoty "1"/"0" (pred opravou merania) sa neberú do úvahy
      const v = window.sessionStorage.getItem(FPS_KEY);
      measured = v === "low" || v === "ok";
    } catch {}
    // Jedno pomalé meranie hneď po načítaní (hydratácia, obrázky, v `next dev`
    // aj kompilácia) ešte neznamená slabé zariadenie — a „lite" by sa
    // zapamätalo na celú návštevu (časová os, pripnuté scény, plynulý scroll
    // by stáli). Preto sa NÍZKY výsledok najprv overí druhým meraním o chvíľu
    // neskôr; zníži sa len keď vyjdú obe nízke. Dobrý výsledok platí hneď.
    let probing = false;
    const store = (low: boolean) => {
      measured = true;
      try {
        window.sessionStorage.setItem(FPS_KEY, low ? "low" : "ok");
      } catch {}
    };
    const measure = () => {
      if (cancelled || measured || probing || currentProfile() !== "full") return;
      probing = true;
      probeLowFps().then((res) => {
        if (cancelled || !res) {
          probing = false; // neférové meranie → skúsi sa neskôr
          return;
        }
        if (!res.low) {
          probing = false;
          store(false);
          logProfile("po meraní FPS", `${res.fps} snímok/s`);
          return;
        }
        // nízke: overiť po ~2,5 s, keď sa stránka usadila
        window.setTimeout(() => {
          if (cancelled) return;
          probeLowFps().then((again) => {
            probing = false;
            if (cancelled || !again) return;
            store(again.low);
            if (again.low) apply(detectProfile());
            logProfile("po overení FPS", `${res.fps} → ${again.fps} snímok/s${again.low ? " → lite" : ""}`);
          });
        }, 2500);
      });
    };
    measure();
    const onVisible = () => {
      if (!document.hidden) measure();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    // 2) sleduj zmeny prostredia: systémové „obmedziť pohyb",
    //    typ ukazovateľa (pripojená myš / tablet), šírka okna
    const queries = [
      window.matchMedia("(prefers-reduced-motion: reduce)"),
      window.matchMedia("(pointer: coarse)"),
      window.matchMedia("(min-width: 768px)"),
    ];
    const onChange = () => {
      const next = detectProfile();
      if (next !== currentProfile()) {
        apply(next);
        logProfile("zmena prostredia");
      }
    };
    queries.forEach((q) => q.addEventListener("change", onChange));
    return () => {
      cancelled = true;
      queries.forEach((q) => q.removeEventListener("change", onChange));
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  const setEnabled = useCallback((on: boolean) => {
    writePref(on ? "on" : "off");
    apply(detectProfile());
    logProfile("prepínač Pohyb");
  }, []);

  const value = useMemo(
    () => ({ profile, enabled: profile !== "reduced", setEnabled }),
    [profile, setEnabled],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
