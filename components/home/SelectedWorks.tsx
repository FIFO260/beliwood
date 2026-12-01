"use client";

// ============================================================
// components/home/SelectedWorks.tsx — scéna 4: „Vybrané práce 01 / 05"
// ============================================================
// (koncept scéna 4 — Vandana „Selected work")
//
// REŽIM „pin" (profil full, šírka ≥ 768 px):
//   Sekcia sa pripne na výšku obrazovky. Scrollovanie neposúva stránku,
//   ale prepína diela: vľavo veľký názov (písmená sa prehádžu),
//   [drevo] [rok] a odkaz; vpravo fotka, ktorá sa odhalí zdola a dá sa
//   „rozvíriť". Dole lišta všetkých diel — pod aktuálnym sa plní linka
//   (progress). Klik na položku lišty doscrolluje na dané dielo.
//
// REŽIM „stack" (mobil, lite, reduced, bez JS):
//   Diela idú obyčajne pod sebou, každé s vlastným číslom 01 / 05.
//   Odkazy v lište sú kotvy #dielo-N, fungujú aj bez JavaScriptu.
//
// Prečo dva režimy: pripnutie s prepínaním je zážitok pre počítač;
// na mobile by „zaseknutý" scroll prekážal a na slabom HW sekal.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import StirCanvas from "@/components/fx/StirCanvas";
import ScrambleText from "@/components/fx/ScrambleText";
import { getSmoother } from "@/components/fx/SmoothScroll";
import { useMotion } from "@/components/fx/MotionProvider";
import { ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import type { HomeWork } from "@/lib/homeData";

interface WorksT {
  sample: string;
  worksTitle: string;
  worksView: string;
  worksOf: string;
  heroPhotoAlt: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Jedna fotka diela; plátno na vírenie len keď je dielo aktívne. */
function WorkPhoto({
  work,
  stir,
  soonLabel,
  alt,
  sampleLabel,
}: {
  work: HomeWork;
  stir: boolean;
  soonLabel: string;
  alt: string;
  sampleLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const getImage = useCallback(() => ref.current?.querySelector("img") ?? null, []);
  return (
    <div ref={ref} className="work-photo h-full w-full">
      <Photo
        src={work.img}
        alt={work.img ? work.name : alt}
        soonLabel={soonLabel}
        sampleLabel={work.sample ? sampleLabel : undefined}
        tone={work.tone}
        aspect="3 / 2"
        sizes="(min-width: 768px) 58vw, 100vw"
        className="w-full md:h-full md:[aspect-ratio:auto]"
      >
        {/* vírenie len nad skutočnou fotkou; zástupná plocha ostáva rovná */}
        {stir && work.img && <StirCanvas mode="image" getImage={getImage} />}
      </Photo>
    </div>
  );
}

export default function SelectedWorks({
  works,
  lang,
  t,
  soonLabel,
}: {
  works: HomeWork[];
  lang: string;
  t: WorksT;
  soonLabel: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const { profile } = useMotion();
  const n = works.length;

  useEffect(() => {
    const stage = stageRef.current;
    const wide = window.matchMedia("(min-width: 768px)").matches;
    if (!stage || profile !== "full" || !wide) return;
    setupGsap();

    // kópia poľa referencií pre upratovanie (React môže ref medzitým zmeniť)
    const bars = barsRef.current;

    // Prepnutie do režimu pin cez requestAnimationFrame: setState
    // nevoláme synchrónne v efekte (pravidlo Reactu) a pin sa vytvorí
    // až keď CSS prepne rozloženie (absolútne vrstvy).
    let st: ScrollTrigger | null = null;
    const raf = requestAnimationFrame(() => {
      setPinned(true);
      st = ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: () => `+=${(n - 1) * window.innerHeight}`,
        pin: true,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress * n;
          setActive(Math.min(n - 1, Math.floor(p)));
          // plnenie liniek priamo cez štýl (bez prekresľovania Reactu)
          bars.forEach((bar, i) => {
            if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, p - i))})`;
          });
        },
      });
      stRef.current = st;
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(raf);
      st?.kill();
      stRef.current = null;
      bars.forEach((bar) => bar && (bar.style.transform = ""));
      setPinned(false);
      setActive(0);
    };
  }, [profile, n]);

  // Klik na položku lišty: v režime pin doscrolluj do stredu úseku diela
  const goTo = (i: number) => (e: React.MouseEvent) => {
    const st = stRef.current;
    if (!st) return; // režim stack → nechaj kotvu #dielo-N
    e.preventDefault();
    const y = st.start + ((i + 0.5) / n) * (st.end - st.start);
    const smoother = getSmoother();
    if (smoother) smoother.scrollTo(y, true);
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section ref={rootRef} aria-labelledby="works-title" data-mode={pinned ? "pin" : "stack"} className="works">
      <div ref={stageRef} className="works-stage flex flex-col px-gutter">
        {/* hlavička: nadpis sekcie + počítadlo aktuálneho diela */}
        <div className="flex items-center gap-4 pt-[calc(var(--nav-h)+1.5rem)] pb-8 text-label md:pb-6">
          <h2 id="works-title" className="text-label font-medium">
            {t.worksTitle}
          </h2>
          <span className="works-counter text-muted tabular-nums" aria-hidden>
            {pad(active + 1)} / {pad(n)}
          </span>
        </div>

        <div className="works-list relative flex-1">
          {works.map((w, i) => {
            const isActive = !pinned || i === active;
            const meta = [w.wood, w.year].filter(Boolean) as (string | number)[];
            return (
              <article
                key={w.id ?? `p${i}`}
                id={`dielo-${i + 1}`}
                data-active={i === active}
                aria-hidden={pinned && i !== active ? true : undefined}
                className="work grid gap-6 md:grid-cols-12 md:gap-gutter"
              >
                <div className="flex flex-col justify-center gap-5 md:col-span-5 md:pr-6">
                  <h3 className="text-headline font-medium text-balance hyphens-auto" lang={lang}>
                    <ScrambleText text={w.name} playKey={pinned && i === active ? active : undefined} />
                  </h3>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-label text-muted">
                    {/* poradie (v režime pin ho ukazuje počítadlo hore → skryté) */}
                    <span className="work-number tabular-nums">
                      [{pad(i + 1)} / {pad(n)}]
                    </span>
                    {meta.length ? meta.map((m) => <span key={m}>[{m}]</span>) : <span>[{soonLabel}]</span>}
                  </p>
                  {w.id !== null && (
                    <Link
                      href={`/${lang}/portfolio/${w.id}`}
                      tabIndex={isActive ? undefined : -1}
                      className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label transition-colors hover:border-fg"
                    >
                      {t.worksView}
                      <Arrow />
                    </Link>
                  )}
                </div>
                <div className="order-first md:order-none md:col-span-7 md:h-full">
                  <WorkPhoto
                    work={w}
                    stir={pinned && i === active}
                    soonLabel={soonLabel}
                    alt={t.heroPhotoAlt}
                    sampleLabel={t.sample}
                  />
                </div>
              </article>
            );
          })}
        </div>

        {/* lišta všetkých diel s progress linkou (viditeľná v režime pin) */}
        <ol className="works-index grid grid-cols-5 gap-gutter pt-6 pb-8 text-label">
          {works.map((w, i) => (
            <li key={w.id ?? `i${i}`}>
              <a
                href={`#dielo-${i + 1}`}
                onClick={goTo(i)}
                aria-current={pinned && i === active ? "step" : undefined}
                className={`block transition-colors ${pinned && i === active ? "text-fg" : "text-muted hover:text-fg"}`}
              >
                <span className="relative mb-3 block h-px bg-line" aria-hidden>
                  <span
                    ref={(el) => {
                      barsRef.current[i] = el;
                    }}
                    className="absolute inset-0 origin-left scale-x-0 bg-fg"
                  />
                </span>
                <span className="tabular-nums">{pad(i + 1)}</span>
                <span className="ml-3 hidden truncate lg:inline">{w.name}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
