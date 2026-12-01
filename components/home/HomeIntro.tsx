"use client";

// ============================================================
// components/home/HomeIntro.tsx — scéna 2: úvodný odsek
// ============================================================
// Jedna veta cez celú šírku veľkým písmom (Dieste). Pri príchode do
// obrazovky sa odhalí po riadkoch spoza masky (data-reveal="lines",
// components/fx/reveal.ts). Nad ňou vlasová čiara so štvorčekom
// uprostred — tichý predel ako na Dieste.
//
// Riadkovanie 1,15: pri maskovaní po riadkoch menšie riadkovanie
// orezáva mäkčene a dĺžne (Ľ, Č, Ż) — pravidlo z CLAUDE.md.
// ============================================================

import { useEffect, useRef } from "react";
import { gsap, setupGsap } from "@/components/fx/gsap";
import { wireReveals } from "@/components/fx/reveal";
import { useMotion } from "@/components/fx/MotionProvider";

export default function HomeIntro({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    if (!ref.current || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => wireReveals(ref.current!), ref);
    return () => ctx.revert();
  }, [profile]);

  // Hore len krátky odstup — hero je samo o sebe celá obrazovka,
  // veľká medzera za ním pôsobila ako prázdna stránka (Filip 2026-12-01).
  return (
    <section ref={ref} id={id} className="px-gutter pt-10 pb-section md:pt-14">
      <div className="relative mb-8 h-px bg-line md:mb-12" aria-hidden>
        <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
      </div>
      <p data-reveal="lines" data-stagger="0.08" className="text-headline text-balance">
        {text}
      </p>
    </section>
  );
}
