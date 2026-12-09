"use client";

// ============================================================
// components/timeline/Timeline.tsx — časová os diel (Dieste)
// ============================================================
// Spoločná pre ukážku na domovskej stránke (TimelineTeaser) aj celé
// /portfolio. Podľa eladiodieste.com (koncept → „Animácie podľa
// Dieste"), Filipove úpravy 2026-12-01:
//  - tenká zvislá LINKA v strede; malý ŠTVOREC putuje po nej podľa
//    scrollu a časť linky NAD ním je jasnejšia (progres),
//  - aktuálny rok putuje v pilulke VEDĽA štvorčeka (nikdy pod
//    navigáciou), roky v riadkoch sa vtedy skryjú,
//  - fotky striedavo vľavo / vpravo v rôznych veľkostiach, „schodíky";
//    od linky (5 rem) aj od seba majú voľný priestor,
//  - ešte nedosiahnutá fotka je TMAVOSIVÁ PLOCHA a pri príchode sa
//    fotka raz celá ODHALÍ ZHORA NADOL (nikdy neostane napoly),
//  - HOVER: ostatné fotky stmavnú, hovernutá sa jemne zmenší a VEDĽA
//    nej sa objaví názov diela (globals.css → .tl-caption).
//
// ROČNÝ PANEL (rail, len /portfolio a počítač): zoznam rokov vľavo,
// ostáva na obrazovke počas celej osi; klik doscrolluje na rok,
// aktuálny rok je zvýraznený. Sú to obyčajné odkazy #rok-2025 →
// fungujú aj bez JavaScriptu. Na mobile je panel skrytý.
//
// Skupina s viac ako 2 dielami (napr. 5 diel v jednom roku) sa
// rozdelí na riadky po dvoch.
//
// Profil pohybu:
//  - „full": všetko (štvorček, progres, aktuálny rok, odhalenie fotiek,
//    panel pripnutý cez ScrollTrigger, plynulý scroll),
//  - „lite" (slabší HW / dotyk / úzke okno): štvorček, progres a
//    aktuálny rok BEŽIA tiež (stačí natívny scroll, hýbe sa len
//    transform); fotky sú hneď viditeľné, bez odhalenia a bez pripnutia,
//  - „reduced" / bez JS: nič sa nehýbe, názvy pod fotkami, panel je
//    obyčajný „sticky" zoznam.
// OPRAVA (Filip 2026-12-08): vo „lite" sa efekt predtým preskočil celý,
// no CSS ostatné roky stlmí na 45 % a čaká, že JS označí aktuálny
// (.is-current) → nič nebolo zvýraznené a štvorček stál navrchu.
// Animujú sa len transform / opacity / clip-path → plynulé.
// ============================================================

import { useEffect, useRef } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { getSmoother } from "@/components/fx/SmoothScroll";
import { useMotion } from "@/components/fx/MotionProvider";
import { frameRatios } from "@/lib/photoFrame";
import type { Work, YearGroup } from "@/lib/works";

export interface TimelineT {
  sample: string;
  heroPhotoAlt: string;
}

// Šírka fotky v rámci svojej polovice — striedanie VEĽKOSTI a strany
// vytvára „schodíky" ako na Dieste. TVAR rámu už neurčuje slot, ale
// samotná fotka (lib/photoFrame.ts → adaptiveRatio): na výšku 3/4,
// na šírku 4/3 či 3/2, štvorec 1/1 (Filip 2026-12-02).
// Veľkosť sa určuje PLOCHOU, nie šírkou: fotka na výšku dostane užší
// rám, na šírku širší, takže všetky pôsobia približne rovnako veľké
// (plocha = šírka × výška, šírka ∝ √pomer). Každý rám má navyše strop
// výšky 70svh (Filip 2026-12-02). Čísla = šírka v % stĺpca pre pomer 4/3.
const SHAPES = [{ base: 88 }, { base: 56 }, { base: 72 }, { base: 50 }];
const REF_RATIO = 4 / 3;
const MAX_HEIGHT = "70svh";

/** Kotva roku pre panel rokov, napr. „rok-2025" alebo „rok-bez-roku". */
export const yearAnchor = (year: number | null) => `rok-${year ?? "bez-roku"}`;

function Item({
  work,
  shape,
  lang,
  soonLabel,
  alt,
  side,
  sampleLabel,
  priority = false,
}: {
  work: Work;
  /** prvá fotka osi na /portfolio = LCP → načítať hneď (next/image priority) */
  priority?: boolean;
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
        // tvar rámu z fotky; bez fotky (zástupné dielo) pevné 4/3
        aspect="4 / 3"
        place="timeline"
        frame={work.frames[0] ?? null}
        sizes="(min-width: 768px) 40vw, 90vw"
        priority={priority}
        imgClassName="tl-img"
        className="tl-figure"
      />
      {/* názov: bez JS / lite / dotyk pod fotkou; vo full s myšou sa
          ukáže VEDĽA fotky pri hoveri (globals.css → .tl-caption) */}
      <span className="tl-caption mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-label" data-side={side}>
        <span lang={work.nameLang !== lang ? work.nameLang : undefined}>{work.name}</span>
        {/* skutočné dielo: rok (čoskoro len pri prázdnom zástupnom mieste) */}
        {work.id === null ? (
          <span className="text-muted">[{soonLabel}]</span>
        ) : work.year ? (
          <span className="text-muted tabular-nums">[{work.year}]</span>
        ) : work.wood ? (
          <span className="text-muted">[{work.wood}]</span>
        ) : null}
      </span>
    </>
  );
  // šírka podľa plochy (viď SHAPES) a strop výšky 70svh → šírka najviac
  // 70svh × pomer; na telefóne celá šírka, tiež s tým stropom
  const ratio = work.frames[0] ? frameRatios(work.frames[0], "timeline").desktop : REF_RATIO;
  const pct = Math.min(100, Math.round(shape.base * Math.sqrt(ratio / REF_RATIO)));
  const style = {
    "--tl-w": `${pct}%`,
    "--tl-cap": `calc(${MAX_HEIGHT} * ${ratio.toFixed(4)})`,
  } as React.CSSProperties;
  const cls = `tl-item relative block w-[min(100%,var(--tl-cap))] md:w-[min(var(--tl-w),var(--tl-cap))] ${side === "left" ? "md:ml-auto" : ""}`;
  return work.id !== null ? (
    <Link href={`/${lang}/portfolio/${work.id}`} className={cls} style={style}>
      {inner}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {inner}
    </div>
  );
}

/** Rozdelenie na dvojice: [a,b,c] → [[a,b],[c]] */
function pairs<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}

export default function Timeline({
  groups,
  lang,
  t,
  soonLabel,
  rail,
  priorityFirst = false,
  railOtherLabel,
}: {
  groups: YearGroup[];
  lang: string;
  t: TimelineT;
  soonLabel: string;
  /** ročný panel vľavo (len /portfolio); hodnota = aria-label panelu */
  rail?: string;
  /** prvá fotka je nad zlomom (/portfolio) → priority; na domove je os
   *  pod zlomom, tam nie (LCP je hero) */
  priorityFirst?: boolean;
  /** položka ročného panelu pre diela bez roku („Ďalšie" — Filip 2026-12-02,
   *  namiesto „[bez roku]", ktoré pôsobilo ako chyba); predvolene soonLabel */
  railOtherLabel?: string;
}) {
  // Popisok skupiny bez roku NA LINKE: [čoskoro] LEN keď sú v nej iba
  // zástupné miesta. Filip 2026-12-02: „[bez roku]" pôsobí ako chyba → pre skutočné
  //  diela bez roku sa ukáže ich DREVO (ak ho majú všetky v skupine rovnaké),
  //  inak nič. [čoskoro] ostáva len pre skupinu samých zástupných miest.
  const yearlessFor = (g: YearGroup): string => {
    const real = g.works.filter((w) => w.id !== null);
    if (!real.length) return `[${soonLabel}]`;
    const woods = new Set(real.map((w) => w.wood));
    const wood = woods.size === 1 ? [...woods][0] : null;
    return wood ? `[${wood}]` : "";
  };
  // ročný panel: diela bez roku ako „Ďalšie" (bez zátvoriek, ako roky)
  const railOther = railOtherLabel ?? soonLabel;
  const bodyRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    const body = bodyRef.current;
    const dot = dotRef.current;
    const progress = progressRef.current;
    // reduced = nič sa nehýbe; full aj lite majú štvorček, progres a aktuálny rok
    if (!body || !dot || !progress || profile === "reduced") return;
    const full = profile === "full";
    setupGsap();
    const railLinks = railRef.current ? [...railRef.current.querySelectorAll<HTMLElement>("a")] : [];
    const ctx = gsap.context(() => {
      const range = { trigger: body, start: "top 60%", end: "bottom 60%", scrub: 0.5, invalidateOnRefresh: true };
      // štvorček putuje po linke (transform, nie top → plynulé)
      gsap.fromTo(dot, { y: 0 }, { y: () => body.offsetHeight - dot.offsetHeight, ease: "none", scrollTrigger: range });
      // jasnejšia časť linky NAD štvorčekom = progres (scaleY od vrchu)
      gsap.fromTo(progress, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: range });

      // aktuálny rok (prechádza úrovňou 60 % obrazovky)
      body.querySelectorAll<HTMLElement>("[data-year-row]").forEach((row, gi) => {
        ScrollTrigger.create({
          trigger: row,
          start: "top 60%",
          end: "bottom 60%",
          toggleClass: { targets: row, className: "is-current" },
          onToggle: (self) => {
            if (!self.isActive) return;
            dot.style.setProperty("--dot", row.dataset.tone || "var(--fg)");
            // rok cestuje VEDĽA štvorčeka (ten je vždy na 60 % výšky
            // okna → nikdy pod navigáciou)
            if (yearRef.current) yearRef.current.textContent = row.dataset.year ?? "";
            railLinks.forEach((a, i) => a.toggleAttribute("data-current", i === gi));
          },
        });
      });

      // fotky: tmavosivá plocha → fotka sa pri príchode raz celá
      // odhalí zhora nadol (nikdy neostane napoly — Filip 2026-12-01)
      // (len „full"; vo „lite" sú fotky hneď viditeľné)
      if (full) body.querySelectorAll<HTMLElement>(".tl-figure").forEach((fig) => {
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

      // Ročný panel: s plynulým scrollom (ScrollSmoother) nefunguje CSS
      // „sticky" (obsah sa posúva cez transform) → pripneme ho cez
      // ScrollTrigger na výšku celej osi, bez pridaného miesta.
      const list = railRef.current?.querySelector<HTMLElement>("ol");
      if (full && list && getSmoother()) {
        ScrollTrigger.create({
          trigger: body,
          start: "top 30%",
          end: () => `bottom ${Math.round(window.innerHeight * 0.3 + list.offsetHeight)}px`,
          pin: list,
          pinSpacing: false,
          invalidateOnRefresh: true,
        });
      }
    }, body);
    return () => ctx.revert();
  }, [profile]);

  // Klik na rok v paneli: s plynulým scrollom ho posunieme my (natívna
  // kotva by s transformovaným obsahom skočila zle); inak kotva.
  const goToYear = (id: string) => (e: React.MouseEvent) => {
    const smoother = getSmoother();
    const target = document.getElementById(id);
    if (!smoother || !target) return;
    e.preventDefault();
    smoother.scrollTo(target, true, "top 25%");
    history.replaceState(null, "", `#${id}`);
  };

  // poradové číslo fotky naprieč celou osou (striedanie tvarov)
  let k = 0;

  const body = (
    <div ref={bodyRef} className="timeline relative min-w-0">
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
          className="tl-dot-year absolute top-1/2 left-4 max-md:hidden -translate-y-1/2 rounded-full bg-canvas/80 px-2.5 py-0.5 text-label whitespace-nowrap text-fg tabular-nums backdrop-blur-md empty:hidden"
        />
      </span>

      <ol className="relative flex flex-col gap-14 md:gap-28">
        {groups.map((g, gi) => (
          <li
            // rok + poradie: skupín bez roku môže byť viac (domov v dev)
            key={`${g.year ?? "soon"}-${gi}`}
            id={rail ? yearAnchor(g.year) : undefined}
            data-year-row
            data-year={g.year ?? (yearlessFor(g) || undefined)}
            data-tone={g.works[0]?.tone ?? undefined}
            // scroll-mt: kotva z panelu neskončí pod navigáciou
            className="relative flex scroll-mt-[calc(var(--nav-h)+2rem)] flex-col gap-14 pl-8 md:gap-28 md:pl-0"
          >
            {/* rok NA linke (pozadie zakryje linku pod číslom); bez roku a bez
                spoločného dreva sa nevykreslí nič */}
            {(g.year !== null || yearlessFor(g)) && (
              <p className="tl-year -mb-8 text-headline font-medium tabular-nums md:absolute md:mb-0 md:top-0 md:left-1/2 md:-translate-x-1/2 md:bg-canvas md:px-4">
                {g.year ?? <span className="text-label font-normal tracking-normal text-muted">{yearlessFor(g)}</span>}
              </p>
            )}
            {pairs(g.works).map((row, ri) => (
              <div key={ri} className={`grid gap-6 md:grid-cols-2 md:gap-0 ${ri === 0 ? "md:pt-16" : ""}`}>
                {row.map((w, wi) => {
                  // striedanie strán podľa skupiny aj riadku
                  const left = (gi + ri + wi) % 2 === 0;
                  const n = k++;
                  const shape = SHAPES[n % SHAPES.length];
                  return (
                    <div
                      key={w.id ?? `${gi}-${ri}-${wi}`}
                      className={`md:row-start-1 ${
                        // 5 rem od stredovej linky → fotky sa linky ani seba nedotýkajú
                        left ? "md:col-start-1 md:pr-20" : "md:col-start-2 md:pl-20"
                      } ${
                        // druhá fotka v riadku je posunutá nižšie → „schodík"
                        wi === 1 ? "md:mt-[30%]" : ""
                      }`}
                    >
                      <Item
                        work={w}
                        shape={shape}
                        lang={lang}
                        soonLabel={soonLabel}
                        alt={t.heroPhotoAlt}
                        side={left ? "left" : "right"}
                        sampleLabel={t.sample}
                        // LEN úplne prvá fotka osi
                        priority={priorityFirst && n === 0}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );

  if (!rail) return body;

  return (
    <div className="md:grid md:grid-cols-[7rem_minmax(0,1fr)] md:gap-gutter">
      <nav ref={railRef} aria-label={rail} className="hidden md:block">
        {/* sticky = bez plynulého scrollu (lite, reduced, bez JS); vo full
            panel pripne ScrollTrigger (viď efekt vyššie) */}
        <ol className="sticky top-[30vh] flex flex-col gap-2 text-label tabular-nums">
          {groups.map((g) => {
            const id = yearAnchor(g.year);
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={goToYear(id)}
                  className="text-muted hover:text-fg data-[current]:text-fg"
                >
                  {g.year ?? railOther}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      {body}
    </div>
  );
}
