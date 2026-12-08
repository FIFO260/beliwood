"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { setupGsap, ScrollTrigger, ScrollSmoother } from "./gsap";
import { useMotion } from "./MotionProvider";

declare global {
  interface Window {
    __smoother?: ScrollSmoother | null;
  }
}

/** Programový prístup k smooth scrollu (anchor linky a pod.). */
export const getSmoother = () =>
  (typeof window !== "undefined" && window.__smoother) || null;

/**
 * ScrollSmoother obal celej stránky. Fixné prvky (navbar, prepínače)
 * musia žiť MIMO tohto wrappera.
 * data-speed / data-lag na prvkoch vo vnútri fungujú automaticky.
 *
 * Plynulý scroll beží LEN v profile "full" (počítač s myšou, dosť
 * výkonu, Motion zapnutý). Na dotyku a slabých zariadeniach by
 * prekážal natívnemu scrollu a míňal výkon. Obal (div) sa vykreslí
 * vždy, aby sa pri prepnutí profilu nemenila štruktúra stránky.
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { profile } = useMotion();

  useLayoutEffect(() => {
    setupGsap();
    if (profile !== "full") {
      // OPRAVA (Filip 2026-12-08: ~650 px prázdna plocha pod pätou na /sk).
      // ScrollSmoother nastavuje <body style="height: …"> = výška obsahu
      // VRÁTANE pripnutých scén (pin spacer hero pridá 0,75 výšky okna).
      // Keď sa profil počas návštevy zníži z "full" na "lite" (meranie FPS
      // v MotionProvider) alebo "reduced", smoother sa zruší, ale inline
      // výška na <body> zostala → stránka bola dlhšia o starý pin.
      // Bez smootheru <body> žiadnu vlastnú výšku mať nesmie.
      // Zmazať nestačí raz: zrušený smoother má ešte zapísaný „scroller
      // proxy" a najbližší prepočet ScrollTriggeru (refresh) cez neho
      // výšku na <body> zapíše znova (overené v Chrome so spomaleným CPU).
      // Preto ju mažeme aj po KAŽDOM prepočte, kým plynulý scroll nebeží.
      const clearHeight = () => document.body.style.removeProperty("height");
      ScrollTrigger.addEventListener("refresh", clearHeight);
      clearHeight();
      ScrollTrigger.refresh();
      return () => ScrollTrigger.removeEventListener("refresh", clearHeight);
    }

    const isDesktop = window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches;
    const smoother = ScrollSmoother.create({
      wrapper: wrapperRef.current!,
      content: contentRef.current!,
      smooth: 1.4,
      effects: true,
      smoothTouch: false,
      normalizeScroll: isDesktop,
    });
    window.__smoother = smoother;

    return () => {
      smoother.kill();
      window.__smoother = null;
    };
    // profil v závislostiach: prepnutie Motion smoother vytvorí / zruší
  }, [profile]);

  // Po navigácii hore + prepočet trigger pozícií pre novú výšku obsahu
  useLayoutEffect(() => {
    const id = window.setTimeout(() => {
      const hash = window.location.hash;
      if (hash) {
        const target = document.querySelector(hash);
        if (target && window.__smoother) {
          ScrollTrigger.refresh();
          window.__smoother.scrollTo(target, false, "top 100px");
          return;
        }
      }
      window.__smoother?.scrollTop(0);
      ScrollTrigger.refresh();
    }, 60);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // refresh aj po dohraní obrázkov (menia výšku stránky)
  useLayoutEffect(() => {
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  return (
    <div ref={wrapperRef} id="smooth-wrapper">
      <div ref={contentRef} id="smooth-content" className="flex min-h-screen flex-col">
        {children}
      </div>
    </div>
  );
}
