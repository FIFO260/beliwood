"use client";

// ============================================================
// components/fx/StickyAside.tsx — bočný panel, ktorý ostáva na mieste
// ============================================================
// Použitie: obsah zásad ochrany údajov (/ochrana-udajov). Panel ostáva
// na obrazovke, kým čitateľ prechádza text vedľa neho.
//
// PREČO nie len CSS `position: sticky`: v profile full beží plynulý
// scroll (ScrollSmoother), ktorý posúva obsah cez transform — vtedy
// sticky nefunguje. Preto:
//  - bez plynulého scrollu (lite, reduced, bez JS): CSS sticky,
//  - s plynulým scrollom: panel pripne ScrollTrigger na výšku rodiča.
// Klik na kotvu v paneli (#sekcia-3) s plynulým scrollom posunieme my;
// natívna kotva by s transformovaným obsahom skočila zle.
// ============================================================

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/fx/MotionProvider";
import { ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { getSmoother } from "@/components/fx/SmoothScroll";

export default function StickyAside({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    const inner = ref.current;
    const parent = inner?.parentElement?.parentElement; // obal celej sekcie (aside → mriežka)
    if (!inner || !parent || profile !== "full" || !getSmoother()) return;
    setupGsap();
    const offset = () => Math.round(window.innerHeight * 0.18);
    const st = ScrollTrigger.create({
      trigger: inner,
      start: () => `top ${offset()}px`,
      endTrigger: parent,
      end: () => `bottom ${offset() + inner.offsetHeight}px`,
      pin: inner,
      pinSpacing: false,
      invalidateOnRefresh: true,
    });
    return () => st.kill();
  }, [profile]);

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    const smoother = getSmoother();
    if (!a || !smoother) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    smoother.scrollTo(target, true, "top 18%");
    history.replaceState(null, "", a.hash);
  };

  return (
    // onClick len zachytí kliky na odkazy vnútri (delegovanie); odkazy
    // samy sú ovládateľné klávesnicou (Enter vyvolá ten istý klik)
    <div ref={ref} onClick={onClick} className={`sticky top-[18vh] ${className}`}>
      {children}
    </div>
  );
}
