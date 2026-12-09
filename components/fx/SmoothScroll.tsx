"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { setupGsap, ScrollTrigger, ScrollSmoother } from "./gsap";
import { useMotion } from "./MotionProvider";

declare global {
  interface Window {
    __smoother?: ScrollSmoother | null;
  }
}

// ── OBNOVA POLOHY pri Späť / Dopredu (Filip 2026-12-09) ──────────
// Next.js (app router) pri návrate NEscrolluje a prehliadač by obnovil
// polohu na stránke, ktorej výšku ešte len dopočíta ScrollSmoother (pin
// spacery) → skok navrch. Navyše sme po KAŽDEJ zmene adresy sami skočili na
// začiatok. Teraz: polohu každej stránky si pamätáme, a pri návrate cez
// históriu (popstate), pri obnovení stránky a pri návrate z iného webu ju
// obnovíme — opakovane, kým sa nedopočíta výška (pin spacery, obrázky).
const SCROLL_KEY = "bw-scroll";
/** Posledná známa poloha podľa adresy (cesta bez jazykového/hash dielu sa nerieši). */
const positions = new Map<string, number>();
/** Adresa, ktorej polohu práve sledujeme (aktuálne zobrazená stránka). */
let activePath: string | null = null;
/** Prišla zmena adresy z histórie (tlačidlo Späť, gesto, Dopredu)? */
let traversing = false;

const persistPositions = () => {
  try {
    window.sessionStorage.setItem(SCROLL_KEY, JSON.stringify(Object.fromEntries(positions)));
  } catch {}
};
const loadPosition = (path: string): number | undefined => {
  const mem = positions.get(path);
  if (mem !== undefined) return mem;
  try {
    const all = JSON.parse(window.sessionStorage.getItem(SCROLL_KEY) || "{}") as Record<string, number>;
    return typeof all[path] === "number" ? all[path] : undefined;
  } catch {
    return undefined;
  }
};
/** Skutočná poloha: pri zámku scrollu (otvorené menu) je <body> pripnutý, scrollY je 0. */
const currentY = () => {
  const b = document.body;
  return b.style.position === "fixed" ? -(parseFloat(b.style.top) || 0) : window.scrollY;
};
/** Typ načítania dokumentu: reload / back_forward → polohu obnovíme aj po plnom načítaní. */
const navigationType = () =>
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;

/**
 * OKAMŽITÝ skok na polohu `y` — bez tweenu, bez dobehu (Filip 2026-12-09:
 * obnova bola vidieť ako pomalé „doskrolovanie" z Materiálov do Vybraných prác).
 *  1) smoother.scrollTop(y) vykreslí obsah hneď (nie scrollTo s dobehom),
 *  2) ScrollTrigger.update() prepočíta progress všetkých spúšťačov,
 *  3) každý „scrub" (vyhladzovací tween: rastové kruhy, časová os, …) sa dokončí
 *     naraz, takže animácie hneď stoja v stave pre túto polohu a neprehrávajú sa.
 */
function snapTo(y: number) {
  const smoother = window.__smoother;
  if (smoother) smoother.scrollTop(y);
  else window.scrollTo({ top: y, behavior: "instant" });
  ScrollTrigger.update();
  ScrollTrigger.getAll().forEach((st) => {
    const scrub = st.getTween();
    if (scrub) {
      scrub.progress(1);
      return;
    }
    // jednorazové odhalenia (fotky na časovej osi, texty): spúšťač, ktorého
    // začiatok sme preskočili, má byť v koncovom stave, nie sa rozbehnúť až teraz
    if (st.animation && st.progress > 0) st.animation.progress(1);
  });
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

    // GESTO SPÄŤ na trackpade (Filip 2026-12-09, Zen/Firefox, Chrome na Macu):
    // normalizeScroll počúva KAŽDÉ wheel udalosť (non-passive) a volá
    // preventDefault — aj vodorovnú. Prehliadač potom nezačne gesto
    // „potiahnutie dvoma prstami = Späť" (Firefox ho spúšťa z vodorovných
    // wheel udalostí, ktoré stránka nezruší). Vodorovné (|deltaX| > |deltaY|)
    // preto zachytíme vo FÁZE ZACHYTENIA na okne ešte pred GSAPom a ďalej
    // ich nepustíme — GSAP ich nevidí, nezruší ich, a prehliadač naloží s nimi
    // po svojom. Zvislé ostávajú pod normalizerom ako doteraz. Poslucháč sa
    // registruje PRED vytvorením smootheru, aby bol vždy prvý.
    const letSwipeThrough = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopImmediatePropagation();
    };
    if (isDesktop) window.addEventListener("wheel", letSwipeThrough, { capture: true, passive: true });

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
      window.removeEventListener("wheel", letSwipeThrough, { capture: true });
      smoother.kill();
      window.__smoother = null;
    };
    // profil v závislostiach: prepnutie Motion smoother vytvorí / zruší
  }, [profile]);

  // História: prehliadač nech neobnovuje polohu sám (zápasil by so smootherom
  // a pin spacermi); robíme to my. Sledovanie polohy aktuálnej stránky a jej
  // uloženie pri odchode / skrytí karty.
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const onPop = () => {
      // len zmena STRÁNKY je návrat v histórii; odkaz na kotvu v tej istej
      // stránke (#rok-2025, #dielo-2) tiež vyvolá popstate, no nič neobnovujeme
      if (window.location.pathname !== activePath) traversing = true;
    };
    const onScroll = () => {
      // zapisujeme LEN kým adresa sedí so zobrazenou stránkou: po zmene adresy
      // Next ešte skočí navrch (scroll udalosť s novou adresou) a to nesmie
      // prepísať polohu starej stránky
      if (activePath !== null && window.location.pathname === activePath) positions.set(activePath, currentY());
    };
    const onHide = () => {
      if (activePath !== null && window.location.pathname === activePath) positions.set(activePath, currentY());
      persistPositions();
    };
    const onVisibility = () => document.visibilityState === "hidden" && onHide();
    window.addEventListener("popstate", onPop);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.history.scrollRestoration = prev;
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Po zmene adresy: nová stránka. Späť/Dopredu (popstate) a prvé načítanie po
  // obnovení → obnoviť uloženú polohu; inak hore. Potom prepočet trigger pozícií.
  useLayoutEffect(() => {
    // poloha odchádzajúcej stránky ide do úložiska (scroll udalosti ju držali aktuálnu)
    if (activePath !== null && activePath !== pathname) persistPositions();
    const first = activePath === null;
    activePath = pathname;
    const wantRestore = traversing || (first && ["reload", "back_forward"].includes(navigationType() ?? ""));
    traversing = false;
    const target = wantRestore ? loadPosition(pathname) : undefined;

    const timers: number[] = [];
    const cleanups: Array<() => void> = [];
    let cancelled = false;
    const t0 = performance.now();
    // zásah návštevníka zastaví obnovu (nebojuje s ním) — krátko po štarte ignorujeme
    // dobeh gesta Späť (kinetické wheel udalosti po prepnutí stránky)
    const stop = (e: Event) => {
      if (e.type === "wheel" && (performance.now() - t0 < 400 || Math.abs((e as WheelEvent).deltaY) < 2)) return;
      cancelled = true;
    };
    const stopEvents = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

    if (target !== undefined && target > 0) {
      stopEvents.forEach((n) => window.addEventListener(n, stop, { passive: true }));
      // NEVIDITEĽNÁ obnova: stránka sa skryje (opacity 0) ešte pred prvým
      // vykreslením, poloha sa nastaví a animácie dokončia v stave pre ňu;
      // opakuje sa, kým sa dopočítajú spúšťače vytvorené až po vykreslení
      // (pin spacery, rastové kruhy, obrázky) a potom sa stránka zjaví
      // (jemné prelnutie). Návštevník nikdy nevidí medzistav ani pohyb.
      const wrapper = wrapperRef.current;
      if (wrapper) {
        wrapper.style.transition = "none";
        wrapper.style.opacity = "0";
      }
      // CSS prechody (napr. odhalenie fotky pripnutého diela, 0,9 s) sa počas
      // skrytia vypnú → stav sa nastaví okamžite a po zjavení sa nič neprehráva
      document.documentElement.setAttribute("data-restoring", "");
      const reveal = () => {
        document.documentElement.removeAttribute("data-restoring");
        if (!wrapper) return;
        wrapper.style.transition = "opacity 0.18s ease-out";
        wrapper.style.opacity = "";
        // inline štýl po prelnutí zmizne (žiadne zvyšky na prvku)
        timers.push(window.setTimeout(() => wrapper.style.removeProperty("transition"), 260));
      };
      const apply = (refresh: boolean, force = true) => {
        if (cancelled) return;
        if (refresh) ScrollTrigger.refresh();
        // po prepočte môže poloha ostať mimo; skok len keď je to treba
        if (force || Math.abs(currentY() - target) > 2) snapTo(target);
      };
      // pred prvým vykreslením: spúšťače detí (pripnuté Vybrané práce) už existujú
      apply(true);
      // po vykreslení: ďalšie spúšťače (useEffect) sa zaregistrujú → prepočet a skok
      timers.push(window.setTimeout(() => apply(true), 0));
      timers.push(window.setTimeout(() => apply(true), 120));
      timers.push(window.setTimeout(() => apply(false), 250));
      // zjaviť: najneskôr ~300 ms (strop 500 ms aj keby sa niečo zaseklo)
      timers.push(window.setTimeout(reveal, 300));
      // neskoré zmeny výšky (obrázky) opraví skok len pri väčšom posune
      timers.push(window.setTimeout(() => apply(true, false), 800));
      timers.push(window.setTimeout(() => apply(true, false), 1600));
      // zrušenie (zásah návštevníka, odchod zo stránky) vždy stránku zjaví
      const prevCleanup = () => {
        document.documentElement.removeAttribute("data-restoring");
        if (wrapper && wrapper.style.opacity === "0") {
          wrapper.style.removeProperty("opacity");
          wrapper.style.removeProperty("transition");
        }
      };
      cleanups.push(prevCleanup);
    } else {
      timers.push(
        window.setTimeout(() => {
          const hash = window.location.hash;
          if (hash) {
            const el = document.querySelector(hash);
            if (el && window.__smoother) {
              ScrollTrigger.refresh();
              window.__smoother.scrollTo(el, false, "top 100px");
              return;
            }
          }
          window.__smoother?.scrollTop(0);
          ScrollTrigger.refresh();
        }, 60),
      );
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      stopEvents.forEach((n) => window.removeEventListener(n, stop));
      cleanups.forEach((fn) => fn());
    };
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
