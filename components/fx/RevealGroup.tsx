"use client";

// ============================================================
// components/fx/RevealGroup.tsx — položky mriežky sa jemne zjavia
// ============================================================
// Obal pre mriežky (vzorky dreva, „Diela z tohto dreva", bloky na
// /o-mne). Každý potomok s atribútom data-reveal-item sa pri príchode
// na obrazovku zjaví:
//   full    — posun zdola (24 px) + prelínanie, postupne po položkách
//   lite    — len prelínanie
//   reduced — nič
// Bez JS je všetko hneď viditeľné (v CSS nič nie je skryté).
// ============================================================

import { useLayoutEffect, useRef } from "react";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";

export default function RevealGroup({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();

  // useLayoutEffect: skrytie sa nastaví pred prvým vykreslením (bez bliknutia)
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll<HTMLElement>("[data-reveal-item]");
      const full = profile === "full";
      gsap.set(items, { opacity: 0, y: full ? 24 : 0 });
      // batch: položky, ktoré prídu naraz (jeden riadok), idú postupne
      ScrollTrigger.batch(items, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: full ? 0.9 : 0.6,
            ease: "beli-out",
            stagger: 0.08,
            clearProps: "opacity,transform",
          }),
      });
    }, root);
    return () => ctx.revert();
  }, [profile]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
