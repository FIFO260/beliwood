"use client";

// ============================================================
// components/home/HomeAbout.tsx — scéna 6: „Ahoj, som Matej."
// ============================================================
// (koncept scéna 6 — Vandana) Obrie písmo cez portrét: prvý riadok
// vľavo nad fotkou, druhý vpravo cez jej spodnú časť. Pod tým krátky
// pravdivý text a odkaz „Viac o mne".
// AUTOROM DIEL JE MATEJ (Filip web len vyvíja a prevádzkuje). Meno,
// fotka a text o Matejovi len s jeho súhlasom (SPEC §14); text zatiaľ
// zástupný, kým ho Matej nedodá.
// Nadpis sa odhalí po riadkoch (maska, riadkovanie 1,15).
// Fotka je zatiaľ zástupná plocha [čoskoro]; v `next dev` ukážkový
// portrét cudzieho človeka ZOZADU so štítkom [ukážka] (nie je to Matej).
// ============================================================

import { useEffect, useRef } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import { gsap, setupGsap } from "@/components/fx/gsap";
import { wireReveals } from "@/components/fx/reveal";
import { useMotion } from "@/components/fx/MotionProvider";

interface AboutT {
  sample: string;
  aboutHello1: string;
  aboutHello2: string;
  aboutMore: string;
  aboutPhotoAlt: string;
  aboutPhotoSampleAlt: string;
}

export default function HomeAbout({
  t,
  text,
  lang,
  soonLabel,
  portrait,
}: {
  t: AboutT;
  text: string;
  lang: string;
  soonLabel: string;
  /** zatiaľ len ukážkový portrét v dev (lib/devSamples.ts); inak null */
  portrait: string | null;
}) {
  const ref = useRef<HTMLElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    if (!ref.current || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => wireReveals(ref.current!), ref);
    return () => ctx.revert();
  }, [profile]);

  return (
    <section ref={ref} aria-labelledby="about-title" className="px-gutter pt-[calc(var(--section)*0.5)] pb-section">
      <div className="relative grid md:grid-cols-12">
        {/* portrét: na počítači v strede-vpravo, nadpis ho prekrýva */}
        <div className="md:col-span-4 md:col-start-6 md:row-start-1">
          <Photo
            src={portrait}
            // ukážková fotka nesmie mať alt „Matej" — nie je to on
            alt={portrait ? t.aboutPhotoSampleAlt : t.aboutPhotoAlt}
            // ukážkový portrét (len vývoj) — NIE je to Matej
            sampleLabel={portrait ? t.sample : undefined}
            soonLabel={soonLabel}
            aspect="4 / 5"
            sizes="(min-width: 768px) 34vw, 100vw"
            // spodok portrétu prekrýva nadpis → štítok [čoskoro] hore
            labelPlacement="top"
          />
        </div>
        <h2
          id="about-title"
          className="pointer-events-none relative z-10 -mt-[0.75em] text-display font-medium md:col-span-12 md:col-start-1 md:row-start-1 md:mt-0 md:flex md:flex-col md:justify-between md:py-[8%]"
        >
          <span data-reveal="lines" className="block md:pl-[4%]">
            {t.aboutHello1}
          </span>
          <span data-reveal="lines" data-delay="0.1" className="block md:self-end md:pr-[6%]">
            {t.aboutHello2}
          </span>
        </h2>
      </div>

      <div className="mt-12 grid gap-8 md:mt-20 md:grid-cols-12">
        <p className="max-w-[46ch] text-body md:col-span-5 md:col-start-6">{text}</p>
        <Link
          href={`/${lang}/o-mne`}
          className="inline-flex w-fit items-center gap-2 self-end rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg md:col-span-2 md:col-start-11"
        >
          {t.aboutMore}
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
