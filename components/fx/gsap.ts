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

/** Bežia naplno ťažké efekty (plynulý scroll, pin, WebGL, paralaxa)? */
export const isFullMotion = () => currentProfile() === "full";

export { gsap, ScrollTrigger, ScrollSmoother, SplitText, Observer };
