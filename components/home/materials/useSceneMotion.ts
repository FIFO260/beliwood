"use client";

// ============================================================
// components/home/materials/useSceneMotion.ts — pohyb scény materiálov
// ============================================================
// Rast scény letokruhov so scrollom (GrowthRings, Filip 2026-12-07).
// Otáčanie letokruhov je zvlášť (GrowthRings) — nezávislé od scrollu.
//
// Tri režimy podľa profilu pohybu (lib/motion.ts) a šírky okna:
//  - "pinned"  full + okno ≥ 768 px: scéna sa PRIPNE na celú obrazovku
//              a animácia ide presne so scrollom (scrub) — ako hero
//              (Dieste). Dĺžka: ~1 obrazovka, s viac druhmi ~0,5
//              obrazovky na druh, najviac 2,5 (domov nesmie byť dlhý).
//  - "reveal"  lite (telefón, slabší HW) alebo úzke okno: bez pripnutia,
//              statická kompozícia sa raz jemne zjaví (fade + 24 px).
//  - "static"  reduced (systém alebo prepínač Motion): nič sa nehýbe.
//
// BEZ SKRYTÝCH STAVOV V CSS: server vykreslí hotovú kompozíciu (tak ju
// vidí aj návštevník bez JavaScriptu). Počiatočný stav animácie nastaví
// až GSAP tu (fromTo / from) — keby JS zlyhal, všetko ostane viditeľné.
// ============================================================

import { useLayoutEffect, useSyncExternalStore, type RefObject } from "react";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { useMotion } from "@/components/fx/MotionProvider";

export type SceneMode = "pinned" | "reveal" | "static";

const WIDE = "(min-width: 768px)";
const subscribeWide = (fn: () => void) => {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
};
const readWide = () => window.matchMedia(WIDE).matches;

/** Koľko obrazoviek scrollu je scéna pripnutá (n = počet druhov). */
export const pinLength = (n: number) => Math.min(2.5, Math.max(1, 0.5 * n));

export function useSceneMotion(
  rootRef: RefObject<HTMLElement | null>,
  n: number,
  /** zostaví animáciu pre pripnutý režim do časovej osi (dĺžka 1 = celý scroll) */
  build: (tl: gsap.core.Timeline, root: HTMLElement) => void | (() => void),
  /** volá sa pri každej zmene režimu (napr. prepnutie písmen na samostatné) */
  deps: unknown[] = [],
): SceneMode {
  const { profile } = useMotion();
  const wide = useSyncExternalStore(subscribeWide, readWide, () => false);
  // režim ODVODENÝ z profilu a šírky (ako SelectedWorks) — bez stavu
  const mode: SceneMode = profile === "reduced" ? "static" : profile === "full" && wide ? "pinned" : "reveal";

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || mode === "static") return;
    setupGsap();
    let extra: void | (() => void);
    const ctx = gsap.context(() => {
      if (mode === "pinned") {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${pinLength(n) * window.innerHeight}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            // ako hero: prepočítať pred pripnutými scénami nižšie (Vybrané práce)
            refreshPriority: 1,
          },
        });
        extra = build(tl, root);
        // časová os má vždy dĺžku 1 → podiely v build() sú „časť scrollu"
        if (tl.duration() < 1) tl.to({}, { duration: 1 - tl.duration() });
      } else {
        // jemné zjavenie raz pri príchode do okna
        gsap.from(root.querySelectorAll("[data-reveal]"), {
          opacity: 0,
          y: 24,
          duration: 0.8,
          ease: "power2.out",
          stagger: 0.08,
          scrollTrigger: { trigger: root, start: "top 75%", once: true },
        });
      }
    }, root);
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => {
      if (typeof extra === "function") extra();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build je nová funkcia pri každom renderi; rozhoduje režim + dáta
  }, [mode, n, ...deps]);

  return mode;
}
