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
    const root = ref.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const chars = root.querySelectorAll<HTMLElement>(".about-title .ch");
      const photo = root.querySelector<HTMLElement>("[data-about-photo]");
      const title = root.querySelector<HTMLElement>(".about-title");
      if (profile === "lite") {
        // lite: len jednoduché prelínanie pri príchode
        gsap.from([title, photo], {
          opacity: 0,
          duration: 0.7,
          stagger: 0.1,
          clearProps: "opacity",
          scrollTrigger: { trigger: root, start: "top 80%", once: true },
        });
        return;
      }
      // FULL 1) písmená ako v hero: natiahnuté a úzke → dosadnú (stagger)
      gsap.fromTo(
        chars,
        { opacity: 0, scaleX: 0.35, scaleY: 1.9, transformOrigin: "50% 100%" },
        {
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.045,
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: title, start: "top 82%", once: true },
        },
      );
      // FULL 2) portrét sa odhalí „stieračom" zdola nahor (clip-path)
      if (photo) {
        gsap.fromTo(
          photo,
          { clipPath: "inset(100% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.3,
            ease: "power3.inOut",
            clearProps: "clipPath",
            scrollTrigger: { trigger: photo, start: "top 85%", once: true },
          },
        );
      }
      // FULL 3) jemná paralaxa: nadpis ide rýchlejšie hore než portrét
      const st = { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.6 };
      gsap.fromTo(title, { yPercent: 12 }, { yPercent: -12, ease: "none", scrollTrigger: st });
      if (photo) gsap.fromTo(photo, { y: -30 }, { y: 30, ease: "none", scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, [profile]);

  /** text rozdelený na písmená (pre animáciu); čítačka číta celý text */
  const letters = (text: string) => (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split("").map((ch, i) => (
          <span key={i} className="ch inline-block whitespace-pre">
            {ch}
          </span>
        ))}
      </span>
    </>
  );

  return (
    <section ref={ref} aria-labelledby="about-title" className="px-gutter pt-[calc(var(--section)*0.5)] pb-section">
      <div className="relative grid md:grid-cols-12">
        {/* portrét: na počítači v strede-vpravo, nadpis ho prekrýva */}
        {/* data-about-photo: odhalenie stieračom + paralaxa (len full) */}
        <div data-about-photo className="md:col-span-4 md:col-start-6 md:row-start-1">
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
          className="about-title pointer-events-none relative z-10 -mt-[0.75em] text-display font-medium md:col-span-12 md:col-start-1 md:row-start-1 md:mt-0 md:flex md:flex-col md:justify-between md:py-[8%]"
        >
          <span className="block md:pl-[4%]">{letters(t.aboutHello1)}</span>
          <span className="block md:self-end md:pr-[6%]">{letters(t.aboutHello2)}</span>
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
