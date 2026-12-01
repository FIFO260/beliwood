"use client";

// ============================================================
// components/home/HomeHero.tsx — scéna 1: „BELI / WOOD"
// ============================================================
// (koncept: docs/ref/koncept-redizajn.md, scéna 1 — Dieste + Vandana)
//
//  - Obrie BELI vľavo hore a WOOD vpravo dole; pri načítaní sa skladajú
//    po písmenách (zdola spoza masky).
//  - Medzi nimi fotka. Pri scrolle sa sekcia „pripne" (zostane stáť)
//    a fotka sa roztiahne zo svojho rámu na celú obrazovku; písmená
//    sa pritom rozostúpia do strán.
//  - Kurzor nad fotkou ju jemne „rozvíri" (StirCanvas, WebGL).
//  - Dole [Slovensko] [Masívne drevo] a „Scroll ↓".
//
// Podľa profilu pohybu:
//   full    — všetko (skladanie, pripnutie + roztiahnutie, vírenie)
//   lite    — len skladanie písmen (rýchlejšie); fotka stojí
//   reduced — nič sa nehýbe, všetko je hneď na mieste
// Bez JS: statické rozloženie z CSS (.hero-frame), písmená viditeľné.
// ============================================================

import { useCallback, useEffect, useRef } from "react";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import StirCanvas from "@/components/fx/StirCanvas";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import type { HomeWork } from "@/lib/homeData";

interface HeroT {
  heroPlace: string;
  heroMaterial: string;
  heroScroll: string;
  heroPhotoAlt: string;
}

/** Slovo rozdelené na písmená v maske (každé písmeno vlastný <span>). */
function Word({ text, className }: { text: string; className: string }) {
  return (
    // data-word = cieľ pre rozostúpenie slov pri scrolle (gsap selektor)
    <span data-assemble data-word={text.toLowerCase()} aria-hidden className={`absolute block overflow-hidden py-[0.06em] ${className}`}>
      {text.split("").map((ch, i) => (
        <span key={i} className="ch inline-block will-change-transform">
          {ch}
        </span>
      ))}
    </span>
  );
}

export default function HomeHero({
  t,
  work,
  soonLabel,
  nextId,
}: {
  t: HeroT;
  work: HomeWork;
  soonLabel: string;
  /** id nasledujúcej sekcie pre odkaz „Scroll" */
  nextId: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();

  const getImage = useCallback(() => photoRef.current?.querySelector("img") ?? null, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || profile === "reduced") return;
    setupGsap();

    const ctx = gsap.context(() => {
      // ── 1) skladanie písmen ──────────────────────────────────
      const words = root.querySelectorAll<HTMLElement>("[data-assemble]");
      words.forEach((w) => w.classList.add("is-assembled")); // vypne CSS poistku
      const chars = root.querySelectorAll<HTMLElement>("[data-assemble] .ch");
      gsap.fromTo(
        chars,
        { yPercent: 105 },
        {
          yPercent: 0,
          duration: profile === "full" ? 1.1 : 0.7,
          ease: "beli-out",
          stagger: profile === "full" ? 0.06 : 0.035,
          delay: 0.1,
          clearProps: "transform",
        },
      );

      // ── 2) pripnutie + roztiahnutie fotky (len full a nie mobil) ─
      if (profile !== "full" || !window.matchMedia("(min-width: 768px)").matches) return;
      const photo = photoRef.current!;
      const slot = slotRef.current!;
      // Počiatočný orez = poloha rámu (.hero-slot). Funkcia namiesto
      // čísla → po zmene veľkosti okna sa prepočíta (invalidateOnRefresh).
      const fromClip = () => {
        const r = slot.getBoundingClientRect();
        const s = root.getBoundingClientRect();
        return `inset(${r.top - s.top}px ${s.right - r.right}px ${s.bottom - r.bottom}px ${r.left - s.left}px)`;
      };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "+=110%",
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo(photo, { clipPath: fromClip }, { clipPath: "inset(0px 0px 0px 0px)" }, 0)
        .to("[data-word='beli']", { xPercent: -18, opacity: 0.15 }, 0)
        .to("[data-word='wood']", { xPercent: 18, opacity: 0.15 }, 0)
        .to("[data-hero-meta]", { opacity: 0 }, 0);
    }, root);

    // po pripnutí treba prepočítať pozície ďalších sekcií
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [profile]);

  return (
    <section ref={rootRef} className="hero-frame relative h-[100svh] min-h-[560px] overflow-hidden">
      {/* Fotka v ráme (orez z CSS); pod ňou neviditeľný „slot" na meranie */}
      <div ref={slotRef} className="hero-slot" aria-hidden />
      <div ref={photoRef} className="hero-photo absolute inset-0">
        <Photo
          src={work.img}
          alt={work.img ? work.name : t.heroPhotoAlt}
          soonLabel={soonLabel}
          tone={work.tone}
          sizes="100vw"
          priority
          labelPlacement="none"
          className="h-full w-full"
        >
          {/* Vírenie len nad skutočnou fotkou. Zástupná plocha ostáva
              rovná — žiadna falošná textúra dreva (DESIGN.md). */}
          {work.img && <StirCanvas mode="image" getImage={getImage} />}
        </Photo>
      </div>
      {/* Štítok [čoskoro] v rohu RÁMU (fotka je cez celú sekciu a orezaná,
          štítok v jej rohu by orez skryl) */}
      {!work.img && (
        <div className="hero-slot z-[1]" aria-hidden>
          <span className="absolute bottom-3 left-3 text-label text-muted md:bottom-4 md:left-4">[{soonLabel}]</span>
        </div>
      )}

      {/* Názov: čítačka prečíta „BELIWOOD", obrie písmená sú len vizuál */}
      <h1 className="pointer-events-none absolute inset-0 z-10 text-mega font-medium text-fg">
        <span className="sr-only">BELIWOOD</span>
        <Word text="BELI" className="top-[calc(var(--nav-h)-0.06em)] left-gutter" />
        <Word text="WOOD" className="right-gutter bottom-[calc(3.5rem-0.06em)]" />
      </h1>

      <div
        data-hero-meta
        className="absolute inset-x-0 bottom-0 z-10 flex h-14 items-center justify-between px-gutter text-label"
      >
        <p className="flex gap-4 text-muted">
          <span>[{t.heroPlace}]</span>
          <span>[{t.heroMaterial}]</span>
        </p>
        <a href={`#${nextId}`} className="inline-flex items-center gap-2 text-fg">
          {t.heroScroll}
          <Arrow dir="down" />
        </a>
      </div>
    </section>
  );
}
