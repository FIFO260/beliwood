"use client";

// ============================================================
// components/home/SpeciesMarquee.tsx — scéna 3: pás druhov dreva
// ============================================================
// „Dub ▪ Orech ▪ Buk ▪ Čerešňa …" obrím písmom, beží vodorovne.
// Rýchlosť sa zväčší pri rýchlom scrolle a SMER sa otočí podľa smeru
// scrollu (Vandana). Celý pás je odkaz na /materialy.
//
// Technika: text je v pruhu dvakrát za sebou. Posúvame ho doľava
// o šírku jednej kópie a potom „skočíme" späť — oko skok nevidí,
// lebo druhá kópia je rovnaká (nekonečná slučka bez medzery).
// Posúvame cez transform (GPU) jedným gsap.ticker-om.
//
// Profil: full = rýchlosť + smer podľa scrollu; lite = len pomalý
// stály beh; reduced = stojí (statický riadok, stále klikateľný).
// Mimo obrazovky sa slučka zastaví (IntersectionObserver).
// ============================================================

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { useMotion } from "@/components/fx/MotionProvider";

function Track({ species, hidden = false }: { species: string[]; hidden?: boolean }) {
  return (
    <span aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {species.map((s, i) => (
        // index v kľúči: krátky zoznam sa opakuje, názvy nie sú unikátne
        <span key={`${s}-${i}`} className="flex items-center">
          <span className="px-[0.35em]">{s}</span>
          {/* oddeľovač: malá bodka v akcente (kreslená, nie znak „•" z písma) */}
          <span aria-hidden className="mx-[0.2em] inline-block h-[0.14em] w-[0.14em] rounded-full bg-accent" />
        </span>
      ))}
    </span>
  );
}

export default function SpeciesMarquee({
  species,
  href,
  label,
}: {
  species: string[];
  href: string;
  label: string;
}) {
  const rowRef = useRef<HTMLSpanElement>(null);
  const { profile } = useMotion();

  // Krátky zoznam by nevyplnil šírku obrazovky → zopakujeme ho.
  const list = species.length >= 6 ? species : [...species, ...species, ...species].slice(0, Math.max(6, species.length));

  useEffect(() => {
    const row = rowRef.current;
    if (!row || profile === "reduced") return;
    setupGsap();

    let x = 0;
    let dir = -1; // -1 = doľava (pri scrolle dole), 1 = doprava
    let boost = 0; // dočasné zrýchlenie z rýchlosti scrollu
    let running = true;
    const base = profile === "full" ? 60 : 35; // px za sekundu

    const st =
      profile === "full"
        ? ScrollTrigger.create({
            trigger: row,
            start: "top bottom",
            end: "bottom top",
            onUpdate: (self) => {
              dir = self.direction === 1 ? -1 : 1;
              boost = Math.min(Math.abs(self.getVelocity()) / 4, 900);
            },
          })
        : null;

    const tick = (_t: number, deltaMs: number) => {
      if (!running) return;
      const half = row.scrollWidth / 2; // šírka jednej kópie
      boost *= 0.92; // zrýchlenie postupne odznie
      x += dir * (base + boost) * (deltaMs / 1000);
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      row.style.transform = `translate3d(${x}px,0,0)`;
    };
    gsap.ticker.add(tick);

    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
    });
    io.observe(row);

    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      st?.kill();
      row.style.transform = "";
    };
  }, [profile]);

  return (
    <section className="overflow-hidden border-y border-line">
      <Link
        href={href}
        aria-label={`${label}: ${species.join(", ")}`}
        className="group block py-6 text-display font-medium whitespace-nowrap text-fg transition-surface hover:text-accent-text md:py-10"
      >
        <span ref={rowRef} className="flex w-max will-change-transform">
          <Track species={list} hidden />
          <Track species={list} hidden />
        </span>
      </Link>
    </section>
  );
}
