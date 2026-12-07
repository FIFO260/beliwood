"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { Observer } from "gsap/Observer";
import { currentProfile } from "@/lib/motion";

let registered = false;

/** Jednotná registrácia pluginov + podpisový easing celej stránky. */
export function setupGsap() {
  if (registered || typeof window === "undefined") return;
  registered = true;
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, ScrollToPlugin, SplitText, CustomEase, Observer);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Prepnutie jazyka (/sk → /en) vymení celý strom stránky. Nové scény
  // volajú ScrollTrigger.refresh() v useLayoutEffect SKÔR, než staré
  // stihnú v useEffect zrušiť svoje triggery → refresh by počítal polohy
  // prvkov, ktoré už nie sú v stránke, a GSAP hlási „Invalid scope"
  // (Filip 2026-12-07, existovalo už pred fázou letokruhov). Na začiatku
  // každého prepočtu preto zrušíme triggery odpojených prvkov; ich vlastné
  // upratanie ich zruší neskôr znova — dvojité kill() nevadí.
  ScrollTrigger.addEventListener("refreshInit", () => {
    ScrollTrigger.getAll().forEach((st) => {
      const el = st.trigger;
      if (el instanceof Element && !el.isConnected) st.kill();
    });
  });
  // rovnaké krivky ako --curve-in-out a --curve-out-expo v globals.css
  CustomEase.create("beli", "0.76, 0, 0.24, 1");
  CustomEase.create("beli-out", "0.16, 1, 0.3, 1");
  gsap.defaults({ ease: "beli-out", duration: 0.9 });
}

/**
 * Má sa pohyb obmedziť? Pôvodne sa tu čítalo len systémové
 * „prefers-reduced-motion". Teraz rozhoduje profil pohybu
 * (lib/motion.ts) — zahŕňa aj prepínač Motion na webe. Názov funkcie
 * ostal, aby staršie komponenty (ešte neprerobené na useMotion())
 * rešpektovali prepínač bez ďalších zmien.
 */
export const prefersReducedMotion = () => currentProfile() === "reduced";

/** Bežia naplno ťažké efekty (plynulý scroll, pin, paralaxa)? */
export const isFullMotion = () => currentProfile() === "full";

export { gsap, ScrollTrigger, ScrollSmoother, SplitText, Observer };
