"use client";

// ============================================================
// components/ui/PageTitle.tsx — obrí nadpis stránky (fáza 3)
// ============================================================
// Filip 2026-12-01: nadpisy /portfolio, /materialy, /ochrana-udajov
// v obrej veľkosti (text-giant) a písmená sa poskladajú ako BELIWOOD
// na domovskej stránke. Vedľa voliteľný štítok v zátvorkách, napr.
// [12 diel].
//
// Profil pohybu:
//   full    — skladanie písmen (natiahnuté → dosadnú), postupne
//   lite    — len prelínanie
//   reduced — nič sa nehýbe
// Bez JS: nadpis je hneď viditeľný (data-assemble skrýva písmená len
// keď je nastavený profil — to robí až JavaScript v hlavičke).
// ============================================================

import { useLayoutEffect, useRef } from "react";
import { Letters, assembleChars, fadeChars } from "@/components/fx/assemble";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";

export default function PageTitle({
  text,
  label,
  children,
}: {
  text: string;
  /** štítok vedľa nadpisu (bez zátvoriek), napr. „12 diel" */
  label?: string;
  /** voliteľný obsah pod nadpisom (napr. filtre) */
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();
  // Slová sa nezalamujú v strede (components/fx/assemble.tsx) → dlhé
  // slovo („Datenschutzerklärung", 20 písmen) by v obrej veľkosti
  // pretieklo cez okraj. Preto veľkosť zhora obmedzíme tak, aby sa
  // NAJDLHŠIE slovo vošlo do šírky okna: šírka / (písmená × 0,6 em).
  // 0,6 em ≈ priemerná šírka písmena Uncut Sans s rezervou.
  const longest = Math.max(...text.split(" ").map((w) => Array.from(w).length));
  const fontSize = `min(var(--text-giant), calc((100vw - 2 * var(--gutter)) / ${(longest * 0.6).toFixed(2)}))`;

  // useLayoutEffect: animácia sa nastaví PRED prvým vykreslením, takže
  // nadpis nebliká (najprv celý, potom skrytý, potom skladanie).
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const word = root.querySelector("[data-assemble]");
    // trieda vypne CSS skrytie (globals.css) — odteraz riadi GSAP
    word?.classList.add("is-assembled");
    if (profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const chars = root.querySelectorAll(".ch");
      const rest = root.querySelectorAll("[data-title-rest]");
      if (profile === "lite") {
        fadeChars(chars);
        gsap.fromTo(rest, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.15, clearProps: "opacity" });
        return;
      }
      assembleChars(chars, { delay: 0.1, stagger: 0.05 });
      gsap.fromTo(
        rest,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.8, ease: "beli-out", delay: 0.5, stagger: 0.08, clearProps: "opacity,transform" },
      );
    }, root);
    return () => ctx.revert();
  }, [profile]);

  return (
    // pt: pod navigáciou (--nav-h) + vzduch
    <div ref={ref} className="px-gutter pt-[calc(var(--nav-h)+3rem)] md:pt-[calc(var(--nav-h)+4rem)]">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h1 className="text-giant font-medium" style={{ fontSize }}>
          {/* py: písmená sa pri skladaní na chvíľu natiahnu nad riadok */}
          <span data-assemble className="inline-block py-[0.06em]">
            <Letters text={text} />
          </span>
        </h1>
        {label && (
          <p data-title-rest className="pb-[0.6em] text-label text-muted tabular-nums">
            [{label}]
          </p>
        )}
      </div>
      {children && (
        <div data-title-rest className="mt-8 md:mt-10">
          {children}
        </div>
      )}
    </div>
  );
}
