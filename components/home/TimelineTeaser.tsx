"use client";

// ============================================================
// components/home/TimelineTeaser.tsx — scéna 5: ukážka časovej osi
// ============================================================
// Podľa eladiodieste.com (Obras), zmerané v prehliadači (koncept →
// „Animácie podľa Dieste"):
//  - tenká zvislá LINKA v strede; malý ŠTVOREC putuje po nej podľa
//    scrollu a časť linky NAD ním je jasnejšia (progres),
//  - aktuálny ROK je jasný, ostatné tlmené (plynulé prepínanie),
//  - fotky striedavo vľavo / vpravo v rôznych veľkostiach, „schodíky";
//    od linky aj od seba majú voľný priestor (Filip 2026-12-01: tesné
//    lepenie na linku pôsobilo preplnene),
//  - aktuálny rok putuje vedľa štvorčeka (nikdy pod navigáciou),
//  - ešte nedosiahnutá fotka je TMAVOSIVÁ PLOCHA a pri scrolle sa do nej
//    fotka ODHALÍ ZHORA NADOL,
//  - HOVER: ostatné fotky stmavnú, hovernutá sa jemne zmenší a VEDĽA
//    nej sa objaví názov diela.
// Celá os bude na /portfolio (fáza 3) — tu je ukážka.
//
// Profil pohybu: všetko vyššie len vo „full". „lite" / „reduced" / bez
// JS: fotky hneď viditeľné, názvy pod fotkami, bodka stojí.
// Animujú sa len transform / opacity / clip-path → plynulé, bez
// prepočtu rozloženia.
// ============================================================

import { useEffect, useRef } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import { gsap, setupGsap } from "@/components/fx/gsap";
import { useMotion } from "@/components/fx/MotionProvider";
import type { HomeWork } from "@/lib/homeData";

interface TimelineT {
  sample: string;
  timelineTitle: string;
  timelineAll: string;
  heroPhotoAlt: string;
}

// Šírka fotky v rámci svojej polovice a pomer strán — striedanie
// vytvára „schodíky" ako na Dieste.
const SHAPES = [
  { aspect: "4 / 3", width: "md:w-[88%]" },
  { aspect: "3 / 4", width: "md:w-[56%]" },
  { aspect: "3 / 2", width: "md:w-[72%]" },
  { aspect: "1 / 1", width: "md:w-[50%]" },
];

function Item({
  work,
  shape,
  lang,
  soonLabel,
  alt,
  side,
  sampleLabel,
}: {
  work: HomeWork;
  shape: (typeof SHAPES)[number];
  lang: string;
  soonLabel: string;
  alt: string;
  side: "left" | "right";
  sampleLabel: string;
}) {
  const inner = (
    <>
      <Photo
        src={work.img}
        alt={work.img ? work.name : alt}
        soonLabel={soonLabel}
        sampleLabel={work.sample ? sampleLabel : undefined}
        tone={work.tone}
        // plocha pred odhalením: neutrálna tmavosivá (DESIGN.md), nie tón
        surface="plain"
        aspect={shape.aspect}
        sizes="(min-width: 768px) 40vw, 90vw"
        imgClassName="tl-img"
        className="tl-figure"
      />
      {/* názov: bez JS / lite / dotyk pod fotkou; vo full s myšou sa
          ukáže VEDĽA fotky pri hoveri (globals.css → .tl-caption) */}
      <span className="tl-caption mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-label" data-side={side}>
        <span>{work.name}</span>
        <span className="text-muted">[{work.wood ?? soonLabel}]</span>
      </span>
    </>
  );
  const cls = `tl-item relative block w-full ${shape.width} ${side === "left" ? "md:ml-auto" : ""}`;
  return work.id !== null ? (
    <Link href={`/${lang}/portfolio/${work.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default function TimelineTeaser({
  groups,
  lang,
  t,
  soonLabel,
}: {
  groups: { year: number | null; works: HomeWork[] }[];
  lang: string;
  t: TimelineT;
  soonLabel: string;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    const body = bodyRef.current;
    const dot = dotRef.current;
    const progress = progressRef.current;
    if (!body || !dot || !progress || profile !== "full") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const range = { trigger: body, start: "top 60%", end: "bottom 60%", scrub: 0.5, invalidateOnRefresh: true };
      // štvorček putuje po linke (transform, nie top → plynulé)
      gsap.fromTo(dot, { y: 0 }, { y: () => body.offsetHeight - dot.offsetHeight, ease: "none", scrollTrigger: range });
      // jasnejšia časť linky NAD štvorčekom = progres (scaleY od vrchu)
      gsap.fromTo(progress, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: range });

      // aktuálny rok (prechádza úrovňou 60 % obrazovky) sa rozsvieti
      body.querySelectorAll<HTMLElement>("[data-year-row]").forEach((row) => {
        gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 60%",
            end: "bottom 60%",
            toggleClass: { targets: row, className: "is-current" },
            onToggle: (self) => {
              if (!self.isActive) return;
              dot.style.setProperty("--dot", row.dataset.tone || "var(--fg)");
              // aktuálny rok cestuje VEDĽA štvorčeka (ten je vždy na 60 %
              // výšky okna → nikdy pod navigáciou)
              if (yearRef.current) yearRef.current.textContent = row.dataset.year ?? "";
            },
          },
        });
      });

      // fotky: tmavosivá plocha → fotka sa odhalí zhora nadol.
      // OPRAVA 2026-12-01 (Filip): odhalenie predtým sledovalo scroll
      // (scrub) a dokončilo sa až na 45 % výšky okna — fotka nižšie na
      // obrazovke ostala orezaná a pod ňou svietil pruh plochy. Teraz sa
      // odhalenie pri príchode fotky PREHRÁ RAZ CELÉ, nikdy neostane napoly.
      body.querySelectorAll<HTMLElement>(".tl-figure").forEach((fig) => {
        const img = fig.querySelector<HTMLElement>(".tl-img");
        if (!img) return; // zástupná plocha [čoskoro] ostáva plochou
        gsap.fromTo(
          img,
          { clipPath: "inset(0% 0% 100% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.1,
            ease: "power3.inOut",
            clearProps: "clipPath",
            scrollTrigger: { trigger: fig, start: "top 88%", once: true },
          },
        );
      });
    }, body);
    return () => ctx.revert();
  }, [profile]);

  return (
    <section aria-labelledby="timeline-title" className="px-gutter py-section">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-20">
        <h2 id="timeline-title" className="text-headline font-medium">
          {t.timelineTitle}
        </h2>
        <Link
          href={`/${lang}/portfolio`}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
        >
          {t.timelineAll}
          <Arrow />
        </Link>
      </div>

      <div ref={bodyRef} className="timeline relative">
        {/* tenká linka: mobil vľavo, počítač v strede */}
        <span aria-hidden className="absolute top-0 bottom-0 left-[5px] w-px bg-line md:left-1/2" />
        {/* jasnejšia časť linky nad štvorčekom (progres; mení sa len scaleY) */}
        <span
          ref={progressRef}
          aria-hidden
          className="tl-progress absolute top-0 bottom-0 left-[5px] w-px origin-top bg-fg/60 md:left-1/2"
        />
        {/* malý štvorček, ktorý putuje po linke (farba aktuálneho diela) */}
        <span
          ref={dotRef}
          aria-hidden
          className="absolute top-0 left-[5px] z-10 h-2 w-2 -translate-x-1/2 rounded-[2px] bg-[var(--dot,var(--fg))] md:left-1/2"
        >
          {/* aktuálny rok vedľa štvorčeka (vypĺňa ho JS len vo full) */}
          <span
            ref={yearRef}
            className="tl-dot-year absolute top-1/2 left-4 -translate-y-1/2 rounded-full bg-canvas/80 px-2.5 py-0.5 text-label whitespace-nowrap text-fg tabular-nums backdrop-blur-md empty:hidden"
          />
        </span>

        <ol className="relative flex flex-col gap-14 md:gap-28">
          {groups.map((g, gi) => (
            <li
              // rok + poradie: skupín bez roku ([čoskoro]) môže byť viac,
              // samotný rok alebo „soon" by nebol jedinečný kľúč
              key={`${g.year ?? "soon"}-${gi}`}
              data-year-row
              data-year={g.year ?? `[${soonLabel}]`}
              data-tone={g.works[0]?.tone ?? undefined}
              className="relative grid gap-6 pl-8 md:grid-cols-2 md:gap-0 md:pt-16 md:pl-0"
            >
              {/* rok NA linke (pozadie zakryje linku pod číslom) */}
              <p className="tl-year text-headline font-medium tabular-nums md:absolute md:top-0 md:left-1/2 md:-translate-x-1/2 md:bg-canvas md:px-4">
                {g.year ?? <span className="text-label font-normal tracking-normal text-muted">[{soonLabel}]</span>}
              </p>
              {g.works.map((w, wi) => {
                // striedanie strán: fotky sa dotýkajú linky (vnútorným rohom)
                const left = (gi + wi) % 2 === 0;
                return (
                  <div
                    key={w.id ?? `${gi}-${wi}`}
                    className={`md:row-start-1 ${
                      // 5 rem od stredovej linky → fotky sa linky ani seba nedotýkajú
                      left ? "md:col-start-1 md:pr-20" : "md:col-start-2 md:pl-20"
                    } ${
                      // druhá fotka v skupine je posunutá nižšie → „schodík"
                      wi === 1 ? "md:mt-[30%]" : ""
                    }`}
                  >
                    <Item
                      work={w}
                      shape={SHAPES[(gi * 2 + wi) % SHAPES.length]}
                      lang={lang}
                      soonLabel={soonLabel}
                      alt={t.heroPhotoAlt}
                      side={left ? "left" : "right"}
                      sampleLabel={t.sample}
                    />
                  </div>
                );
              })}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
