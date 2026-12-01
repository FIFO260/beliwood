"use client";

// ============================================================
// components/home/TimelineTeaser.tsx — scéna 5: ukážka časovej osi
// ============================================================
// (koncept scéna 5 — Dieste) Zvislá vlasová linka v strede, na nej
// roky, fotky striedavo vľavo a vpravo v rôznych veľkostiach. Pri
// scrolle po linke putuje štvorcová bodka vo farbe diela a aktuálny
// rok sa rozsvieti. Celá os je na /portfolio — tu je len ukážka.
//
// Mobil: linka vľavo, rok a fotky pod sebou cez celú šírku.
// Profil reduced / bez JS: bodka stojí hore, všetky roky sú plne
// viditeľné (stlmenie neaktuálnych rokov platí len pri pohybe — CSS).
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

// Striedanie veľkostí a pomerov strán, aby os nepôsobila ako mriežka.
const SHAPES = [
  { aspect: "4 / 3", width: "md:w-[78%]" },
  { aspect: "3 / 4", width: "md:w-[52%]" },
  { aspect: "3 / 2", width: "md:w-[66%]" },
  { aspect: "1 / 1", width: "md:w-[46%]" },
];

function Item({
  work,
  shape,
  lang,
  soonLabel,
  alt,
  align,
  sampleLabel,
}: {
  sampleLabel: string;
  work: HomeWork;
  shape: (typeof SHAPES)[number];
  lang: string;
  soonLabel: string;
  alt: string;
  align: "left" | "right";
}) {
  const body = (
    <>
      <Photo
        src={work.img}
        alt={work.img ? work.name : alt}
        soonLabel={soonLabel}
        sampleLabel={work.sample ? sampleLabel : undefined}
        tone={work.tone}
        aspect={shape.aspect}
        sizes="(min-width: 768px) 30vw, 90vw"
      />
      <span className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-label">
        <span>{work.name}</span>
        <span className="text-muted">[{work.wood ?? soonLabel}]</span>
      </span>
    </>
  );
  const cls = `block w-full ${shape.width} ${align === "left" ? "md:ml-auto" : ""}`;
  return work.id !== null ? (
    <Link href={`/${lang}/portfolio/${work.id}`} className={`${cls} group`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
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
  const { profile } = useMotion();

  useEffect(() => {
    const body = bodyRef.current;
    const dot = dotRef.current;
    if (!body || !dot || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      // bodka putuje po linke podľa scrollu (transform, nie top → plynulé)
      gsap.fromTo(
        dot,
        { y: 0 },
        {
          y: () => body.offsetHeight - dot.offsetHeight,
          ease: "none",
          scrollTrigger: {
            trigger: body,
            start: "top 60%",
            end: "bottom 60%",
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        },
      );
      // aktuálny rok: keď prejde stredom obrazovky, rozsvieti sa a bodka
      // preberie farbu jeho diela
      body.querySelectorAll<HTMLElement>("[data-year-row]").forEach((row) => {
        gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 60%",
            end: "bottom 60%",
            toggleClass: { targets: row, className: "is-current" },
            onToggle: (self) => {
              if (self.isActive) dot.style.setProperty("--dot", row.dataset.tone || "var(--accent)");
            },
          },
        });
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
        <Link href={`/${lang}/portfolio`} className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label transition-surface hover:border-fg">
          {t.timelineAll}
          <Arrow />
        </Link>
      </div>

      <div ref={bodyRef} className="timeline relative">
        {/* vlasová linka: mobil vľavo, počítač v strede */}
        <span aria-hidden className="absolute top-0 bottom-0 left-[5px] w-px bg-line md:left-1/2" />
        {/* putujúca bodka (štvorec) vo farbe diela */}
        <span
          ref={dotRef}
          aria-hidden
          className="absolute top-0 left-[5px] z-10 h-3 w-3 -translate-x-1/2 rounded-full bg-[var(--dot,var(--accent))] transition-[background-color] duration-500 md:left-1/2"
        />

        <ol className="relative flex flex-col gap-16 md:gap-28">
          {groups.map((g, gi) => (
            <li
              // rok + poradie: skupín bez roku ([čoskoro]) môže byť viac,
              // samotný rok alebo „soon" by nebol jedinečný kľúč
              key={`${g.year ?? "soon"}-${gi}`}
              data-year-row
              data-tone={g.works[0]?.tone ?? undefined}
              className="grid gap-6 pl-8 md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-10 md:pl-0"
            >
              {/* rok na linke (pozadie prekryje linku pod číslom) */}
              <p className="tl-year order-first text-headline font-medium tabular-nums md:order-none md:col-start-2 md:row-start-1 md:bg-canvas md:px-4 md:text-center">
                {g.year ?? <span className="text-label font-normal tracking-normal text-muted">[{soonLabel}]</span>}
              </p>
              {g.works.map((w, wi) => {
                // striedanie strán: párne roky začínajú vľavo
                const left = (gi + wi) % 2 === 0;
                return (
                  <div
                    key={w.id ?? `${gi}-${wi}`}
                    className={`md:row-start-1 ${left ? "md:col-start-1" : "md:col-start-3"}`}
                  >
                    <Item
                      work={w}
                      shape={SHAPES[(gi * 2 + wi) % SHAPES.length]}
                      lang={lang}
                      soonLabel={soonLabel}
                      alt={t.heroPhotoAlt}
                      align={left ? "left" : "right"}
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
