"use client";

// ============================================================
// components/home/SelectedWorks.tsx — scéna 4: „Vybrané práce 01 / 05"
// ============================================================
// (koncept scéna 4 — Vandana „Selected work")
//
// REŽIM „pin" (profil full + okno ≥ 768 px):
//   Sekcia sa pripne na výšku obrazovky a scroll prepína diela, jedno
//   na obrazovku: VĽAVO názov (písmená sa prehádžu), [drevo] [rok] a
//   odkaz; VPRAVO fotka (odhalí sa zdola), obe
//   zvisle vycentrované. DOLE lišta 01–05 — pod aktuálnym dielom sa
//   plní linka (progress); klik doscrolluje na dielo.
//
// REŽIM „stack" (mobil, lite, reduced, bez JS):
//   Čisté páry fotka + názov pod sebou. Na počítači je názov zarovnaný
//   so SPODKOM svojej fotky (vľavo), na mobile je fotka nad názvom.
//   Odkazy v lište sú kotvy #dielo-N (fungujú aj bez JavaScriptu).
//
// OPRAVA 2026-12-01 (Filip): pin sa pri profile full nezapol. Režim
// sa predtým prepínal cez setState v requestAnimationFrame a pin sa
// vytváral v tom istom snímku — ešte pred prekreslením rozloženia,
// takže meral vysoký zoznam. Teraz je režim odvodený priamo z profilu
// a šírky okna (bez stavu) a pin vzniká v useLayoutEffect, keď je
// rozloženie už prepnuté.
// ============================================================

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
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

// Šírka okna ≥ 768 px ako „store" (useSyncExternalStore): server a
// hydratácia vidia false (= stack), potom skutočnú hodnotu.
const WIDE = "(min-width: 768px)";
const subscribeWide = (fn: () => void) => {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
};
const readWide = () => window.matchMedia(WIDE).matches;

/** Fotka diela (nehybná pod kurzorom — vírenie Filip zrušil 2026-12-02).
 *  Fotka je aj odkaz na detail diela (Filip 2026-12-09). Cieľ je JEDEN na
 *  dielo: tlačidlo „Pozrieť dielo" ostáva jediným odkazom pre klávesnicu
 *  a čítačku, odkaz na fotke je z nich vyradený (tabIndex −1, aria-hidden),
 *  myš a dotyk ho používajú normálne. */
function WorkPhoto({
  work,
  href,
  soonLabel,
  alt,
  sampleLabel,
}: {
  work: HomeWork;
  /** adresa detailu; bez nej (zástupné dielo) je fotka len obrázok */
  href: string | null;
  soonLabel: string;
  alt: string;
  sampleLabel: string;
}) {
  const photo = (
    // .work-photo: výšku a pomer strán určuje CSS podľa režimu (globals.css);
    // rám je vždy veľký a pevný, fotka ho vyplní (výrez + ohnisko)
    <div className="work-photo">
      <Photo
        src={work.img}
        alt={work.img ? work.name : alt}
        soonLabel={soonLabel}
        sampleLabel={work.sample ? sampleLabel : undefined}
        tone={work.tone}
        place="selected"
        frame={work.frames[0] ?? null}
        sizes="(min-width: 768px) 62vw, 100vw"
        className="h-full w-full"
      />
    </div>
  );
  return href ? (
    <Link href={href} tabIndex={-1} aria-hidden="true" className="work-photo-link">
      {photo}
    </Link>
  ) : (
    photo
  );
}

/** Veľkosť názvu: dlhý názov (> 18 znakov) o 20 % menší; najdlhšie slovo
 *  sa musí zmestiť do stĺpca (globals.css → .work-title). */
function titleFit(name: string): React.CSSProperties {
  const longest = Math.max(1, ...name.split(/\s+/).map((x) => Array.from(x).length));
  return {
    "--wt-len": (longest * 0.6).toFixed(2),
    "--wt-scale": Array.from(name).length > 18 ? 0.8 : 1,
  } as React.CSSProperties;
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
  const stageRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const { profile } = useMotion();
  const wide = useSyncExternalStore(subscribeWide, readWide, () => false);
  const n = works.length;

  // Režim je ODVODENÝ (nie stav): pin len pri plnom profile na širokom okne.
  const pinned = profile === "full" && wide;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !pinned) return;
    setupGsap();
    // kópia poľa referencií pre upratovanie (React môže ref medzitým zmeniť)
    const bars = barsRef.current;

    const st = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      // každé dielo dostane jednu výšku obrazovky scrollu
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
    // pozície ďalších sekcií sa po pripnutí posunú → prepočítať
    ScrollTrigger.refresh();

    return () => {
      st.kill();
      stRef.current = null;
      bars.forEach((bar) => bar && (bar.style.transform = ""));
    };
  }, [pinned, n]);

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

  const current = pinned ? active : -1;

  return (
    <section aria-labelledby="works-title" data-mode={pinned ? "pin" : "stack"} className="works">
      <div ref={stageRef} className="works-stage flex flex-col px-gutter">
        {/* hlavička: nadpis sekcie + počítadlo aktuálneho diela (pin) */}
        <div className="flex items-baseline gap-4 pt-[calc(var(--nav-h)+1rem)] pb-6 text-label">
          <h2 id="works-title" className="text-label font-medium">
            {t.worksTitle}
          </h2>
          <span className="works-counter text-muted tabular-nums" aria-hidden>
            {pad((pinned ? active : 0) + 1)} / {pad(n)}
          </span>
        </div>

        <div className="works-list relative">
          {works.map((w, i) => {
            const meta = [w.wood, w.year].filter(Boolean) as (string | number)[];
            const hidden = pinned && i !== active;
            return (
              <article
                key={w.id ?? `p${i}`}
                id={`dielo-${i + 1}`}
                data-active={pinned ? i === active : true}
                aria-hidden={hidden || undefined}
                className="work grid gap-5 md:grid-cols-12 md:gap-gutter"
              >
                {/* text: na mobile POD fotkou, na počítači vľavo */}
                <div className="work-text flex flex-col gap-4 md:col-span-4">
                  <h3
                    className="work-title text-headline font-medium text-balance"
                    lang={lang}
                    style={titleFit(w.name)}
                  >
                    <ScrambleText text={w.name} playKey={current === i ? active : undefined} />
                  </h3>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-label text-muted">
                    {/* poradie: v režime pin ho ukazuje počítadlo hore → skryté */}
                    <span className="work-number tabular-nums">
                      [{pad(i + 1)} / {pad(n)}]
                    </span>
                    {meta.length ? meta.map((m) => <span key={m}>[{m}]</span>) : <span>[{soonLabel}]</span>}
                  </p>
                  {w.id !== null && (
                    <Link
                      href={`/${lang}/portfolio/${w.id}`}
                      tabIndex={hidden ? -1 : undefined}
                      className="work-cta inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
                    >
                      {t.worksView}
                      <Arrow />
                    </Link>
                  )}
                </div>
                <div className="order-first md:order-none md:col-span-8">
                  <WorkPhoto
                    work={w}
                    href={w.id !== null ? `/${lang}/portfolio/${w.id}` : null}
                    soonLabel={soonLabel}
                    alt={t.heroPhotoAlt}
                    sampleLabel={t.sample}
                  />
                </div>
              </article>
            );
          })}
        </div>

        {/* lišta všetkých diel s progress linkou (len režim pin) */}
        <ol className="works-index grid grid-cols-5 gap-gutter pt-5 pb-6 text-label">
          {works.map((w, i) => (
            <li key={w.id ?? `i${i}`}>
              <a
                href={`#dielo-${i + 1}`}
                onClick={goTo(i)}
                aria-current={current === i ? "step" : undefined}
                className={`block ${current === i ? "text-fg" : "text-muted hover:text-fg"}`}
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
