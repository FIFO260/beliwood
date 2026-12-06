"use client";

// ============================================================
// app/[lang]/template.tsx — jemný prechod pri navigácii medzi stránkami
// ============================================================
// template.tsx (na rozdiel od layout.tsx) sa v Next.js vytvorí nanovo
// pri každej navigácii → vhodné miesto pre vstupnú animáciu stránky.
//
// Pravidlá:
//  - pri PRVOM načítaní sa neanimuje nič (obsah musí byť hneď viditeľný,
//    žiadne čakanie — LCP),
//  - v profile "reduced" (systém alebo vypnutý Motion) len krátke
//    prelínanie bez pohybu,
//  - inak posun o pár pixelov + prelínanie s krivkou out-expo.
// ============================================================

import { useLayoutEffect, useRef } from "react";
import { gsap, setupGsap } from "@/components/fx/gsap";
import { currentProfile } from "@/lib/motion";

// Modulová premenná prežije navigácie (modul sa nenačítava znova),
// takže vieme rozlíšiť prvé načítanie od ďalších prechodov.
let firstLoad = true;

export default function Template({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (firstLoad) {
      firstLoad = false;
      return;
    }
    setupGsap();
    const reduced = currentProfile() === "reduced";
    // pozor: žiadne autoAlpha — visibility:hidden by sa dedilo na deti
    // a ich vlastné animácie by si zachytili štart ako neviditeľný
    const tween = gsap.fromTo(
      ref.current,
      // Filip 2026-12-01: „jemné prelínanie + zdvih" — 16 px, ~0,35 s,
      // nikdy neblokuje (obsah je hneď klikateľný)
      { opacity: 0, y: reduced ? 0 : 16 },
      {
        opacity: 1,
        y: 0,
        duration: reduced ? 0.2 : 0.35,
        ease: "beli-out",
        clearProps: "all",
      },
    );
    return () => {
      tween.kill();
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
