"use client";

// ============================================================
// components/home/materials/GrowthRings.tsx — scéna 3: letokruhy
// ============================================================
// Náhrada pásu druhov dreva (Filip 2026-12-07 vybral variant C):
// priečny rez kmeňom. V strede kruh s logom BeliWood (Filip 2026-12-07,
// namiesto fotky kresby) s tenkým tehlovým okrajom, okolo nepravidelné
// tenké letokruhy a na niektorých letokruhoch beží názov druhu
// (textPath). Každý textový letokruh je odkaz na stránku druhu.
//
// POHYB:
//  - RAST (scroll): pri profile full na širokom okne sa scéna pripne
//    a letokruhy rastú zo stredu von, kruh s kresbou sa zväčší
//    (useSceneMotion → scrub). Telefón / lite: jemné zjavenie.
//  - OTÁČANIE (nezávislé od scrollu): textové letokruhy sa stále pomaly
//    točia — striedavo opačným smerom, každý inou rýchlosťou — kým je
//    scéna na obrazovke a karta viditeľná (IntersectionObserver +
//    visibilitychange). Scroll pri profile full pridá chvíľu rýchlosť,
//    potom sa plynulo vráti na základnú. Lite: pomalšie, bez zrýchlenia.
//    Reduced: stojí.
//    Otáča sa celá HTML vrstva cez CSS transform (GPU) — každý textový
//    letokruh je vlastné <svg> vo vlastnej vrstve; v snímke sa mení len
//    `transform`, žiadne rozloženie.
// ============================================================

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import logoDark from "@/public/brand/beliwood-znak-tmava.png";
import logoLight from "@/public/brand/beliwood-znak-svetla.png";
import logoOriginal from "@/public/brand/beliwood-znak-povodna-pruhladna.png";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { useMotion } from "@/components/fx/MotionProvider";
import { useSceneMotion } from "./useSceneMotion";
import type { MaterialItem, MaterialLabels } from "./types";
import css from "./scene.module.css";

const DISC = 150; // polomer kruhu s kresbou (jednotky SVG, rez má polomer 500)
const OUTER = 490;
/** veľkosť písma na letokruhu v jednotkách SVG: počítač / telefón (rez je tam menší) */
const FONT = { desk: 30, phone: 46 } as const;

/**
 * Logo v kruhu: obdĺžnik s pomerom loga vpísaný do kruhu, 82 % najväčšej
 * možnej veľkosti (okraj okolo písma). Šírka ako podiel celého rezu
 * (rez = 1000 jednotiek, kruh = 2 × DISC).
 */
const LOGO_RATIO = logoDark.width / logoDark.height;
const LOGO_WIDTH = (0.82 * 2 * DISC * LOGO_RATIO) / Math.sqrt(1 + LOGO_RATIO * LOGO_RATIO) / 1000;

/** základná rýchlosť otáčania (°/s) — každý letokruh iná, striedavo opačný smer */
const SPEEDS = [4, -2.6, 3.2, -1.9, 2.4];
/** počiatočné natočenie, aby sa texty na susedných letokruhoch nezarovnali */
const START_ANGLE = [0, 23, 51, 77, 104];

/** Deterministické „náhodné" číslo 0–1 (rovnaké na serveri aj v prehliadači). */
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Polomery tenkých letokruhov: nepravidelné rozostupy ako skutočné drevo. */
function ringRadii(): number[] {
  const out: number[] = [];
  let r = DISC + 12;
  for (let i = 0; r < OUTER; i++) {
    out.push(r);
    // zaokrúhliť na 0,1: Math.sin dáva na serveri (Node) a v prehliadači
    // iné posledné číslice → React by hlásil nezhodu atribútov pri hydratácii
    r = Math.round((r + 9 + rand(i) * 18) * 10) / 10;
  }
  return out;
}

/** Kruhová dráha pre textPath (začína hore, ide v smere hodinových ručičiek). */
const circlePath = (r: number) => `M 0 ${-r} A ${r} ${r} 0 1 1 0 ${r} A ${r} ${r} 0 1 1 0 ${-r}`;

/** Text zopakovaný toľkokrát, koľko sa ho zmestí na obvod (odhad šírky písma 0,55 em). */
function fillRing(one: string, r: number, font: number): string {
  const times = Math.max(1, Math.floor((2 * Math.PI * r) / (Array.from(one).length * font * 0.55)));
  return one.repeat(times);
}

interface TextRing {
  item: MaterialItem;
  r: number;
  desk: string;
  phone: string;
  muted: boolean;
}

function textRings(items: MaterialItem[], sample: string): TextRing[] {
  const label = (it: MaterialItem) => [it.name, it.character && `[${it.character}]`, it.sample && `[${sample}]`].filter(Boolean).join(" ");
  // jeden druh: jeho názov na dvoch letokruhoch (vnútorný výrazný, vonkajší tlmený)
  const plan: { item: MaterialItem; muted: boolean }[] =
    items.length === 1 ? [{ item: items[0], muted: false }, { item: items[0], muted: true }] : items.map((item) => ({ item, muted: false }));
  const inner = DISC + 70;
  const step = plan.length > 1 ? (OUTER - 40 - inner) / (plan.length - 1) : 0;
  return plan.map(({ item, muted }, i) => {
    const r = Math.round(inner + i * step);
    const one = `${label(item)}   ·   `;
    return { item, r, desk: fillRing(one, r, FONT.desk), phone: fillRing(one, r, FONT.phone), muted };
  });
}

export default function GrowthRings({ items, labels }: { items: MaterialItem[]; labels: MaterialLabels }) {
  const rootRef = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const { profile } = useMotion();
  const n = items.length;
  const radii = ringRadii();
  const rings = textRings(items, labels.sample);

  // ── RAST so scrollom (pripnutá scéna, profil full na širokom okne) ──
  useSceneMotion(rootRef, n, (tl, root) => {
    const thin = [...root.querySelectorAll<SVGCircleElement>("[data-ring]")];
    const grow = [...root.querySelectorAll<HTMLElement>("[data-grow]")];
    const logo = root.querySelector<HTMLElement>("[data-logo]");
    const edge = root.querySelector<SVGCircleElement>("[data-disc-edge]");
    // 1) kruh s logom sa zväčší (logo je HTML vrstva, okraj je v SVG)
    if (logo) tl.fromTo(logo, { scale: 0.35 }, { scale: 1, duration: 0.35, ease: "power2.out" }, 0);
    if (edge) tl.fromTo(edge, { scale: 0.35, svgOrigin: "0 0" }, { scale: 1, duration: 0.35, ease: "power2.out" }, 0);
    // 2) tenké letokruhy rastú zo stredu von, jeden po druhom
    tl.fromTo(
      thin,
      { scale: 0.2, opacity: 0, svgOrigin: "0 0" },
      { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out", stagger: 0.55 / thin.length },
      0.05,
    );
    // 2b) textové letokruhy vyrastú (HTML vrstvy — otáčanie má vlastnú vrstvu vo vnútri)
    grow.forEach((g, i) => {
      tl.fromTo(g, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "power2.out" }, 0.15 + i * 0.12);
    });
  });

  // ── OTÁČANIE: stále, nezávislé od scrollu ─────────────────────
  useEffect(() => {
    const root = rootRef.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const spins = [...root.querySelectorAll<HTMLElement>("[data-spin]")];
    const angles = spins.map((_, i) => START_ANGLE[i % START_ANGLE.length]);
    const factor = profile === "lite" ? 0.5 : 1; // lite: pomalšie
    let boost = 0; // dočasné zrýchlenie zo scrollu (len full), 0 = základná rýchlosť
    let onScreen = false;
    let running = false;

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 100) / 1000; // po prestávke žiadny skok
      // zrýchlenie doznieva: za sekundu klesne na ~10 %
      boost *= Math.pow(0.1, dt);
      spins.forEach((el, i) => {
        angles[i] = (angles[i] + SPEEDS[i % SPEEDS.length] * factor * (1 + boost) * dt) % 360;
        el.style.transform = `rotate(${angles[i].toFixed(2)}deg)`;
      });
    };
    const update = () => {
      const should = onScreen && !document.hidden;
      if (should && !running) gsap.ticker.add(tick);
      if (!should && running) gsap.ticker.remove(tick);
      running = should;
    };

    // na obrazovke = aspoň kúsok scény je vidno (od vstupu po úplný odchod)
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(root);
    document.addEventListener("visibilitychange", update);

    // full: scroll pridá rýchlosť podľa rýchlosti scrollu (najviac 4× základnej)
    const st =
      profile === "full"
        ? ScrollTrigger.create({
            trigger: root,
            start: "top bottom",
            end: "bottom top",
            onUpdate: (self) => {
              boost = Math.max(boost, Math.min(3, Math.abs(self.getVelocity()) / 700));
            },
          })
        : null;

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      st?.kill();
      if (running) gsap.ticker.remove(tick);
    };
  }, [profile]);

  if (!n) return null;

  return (
    <section ref={rootRef} aria-label={labels.section} className={`${css.scene} ${css.ringScene} px-gutter`}>
      <a href={labels.overviewHref} data-reveal className={`${css.sectionLabel} text-label text-muted hover:text-fg`}>
        [{labels.section}]
      </a>
      {/* rez: štvorec veľkosti min(šírka, výška) obrazovky; vrstvy na sebe */}
      <div data-reveal className={css.stage}>
        {/* spodná vrstva: tenké letokruhy + tehlový okraj kruhu (dokola sa netočí) */}
        <svg className={css.layer} viewBox="-500 -500 1000 1000" aria-hidden>
          <g className={css.thinRings}>
            {radii.map((r, i) => (
              <circle key={i} data-ring r={r} fill="none" vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          <circle data-disc-edge r={DISC} fill="none" className={css.discEdge} vectorEffect="non-scaling-stroke" />
        </svg>

        {/* stred: logo BeliWood (HTML vrstva → next/image so srcset). Tri verzie
            bez pozadia: Pôvodná ľan + limetka, Tmavá krém + tehla, Svetlá
            atrament + tehla (prepína CSS podľa <html data-theme>).
            Ozdoba — názov BELIWOOD je na stránke ako nadpis, preto alt="". */}
        <div data-logo className={css.logoLayer} style={{ "--logo-w": LOGO_WIDTH } as React.CSSProperties}>
          {[
            { src: logoOriginal, cls: css.logoOriginal },
            { src: logoDark, cls: css.logoDark },
            { src: logoLight, cls: css.logoLight },
          ].map(({ src, cls }) => (
            <Image
              key={cls}
              src={src}
              alt=""
              aria-hidden
              // logo má ~21 % rezu; rez = min(šírka, výška) voľného miesta
              sizes="(max-aspect-ratio: 1/1) 22vw, 22vh"
              className={`${css.logo} ${cls}`}
            />
          ))}
        </div>

        {/* textové letokruhy: každý vo vlastnej vrstve — vonkajšia rastie (scroll),
            vnútorná sa točí (CSS transform na GPU) */}
        {rings.map((ring, i) => (
          <div key={i} data-grow className={css.layer}>
            <div data-spin className={css.spin} style={{ transform: `rotate(${START_ANGLE[i % START_ANGLE.length]}deg)` }}>
              <svg viewBox="-500 -500 1000 1000" className={css.ringSvg}>
                <defs>
                  <path id={`ring-${uid}-${i}`} d={circlePath(ring.r)} fill="none" />
                </defs>
                <a
                  href={ring.item.href}
                  aria-label={ring.muted ? undefined : ring.item.name}
                  aria-hidden={ring.muted || undefined}
                  tabIndex={ring.muted ? -1 : undefined}
                >
                  <g className={ring.muted ? css.ringTextMuted : css.ringText}>
                    {/* dve verzie: počítač (menšie písmo, viac opakovaní) a telefón */}
                    <text className={css.deskText} fontSize={FONT.desk}>
                      <textPath href={`#ring-${uid}-${i}`} textLength={Math.floor(2 * Math.PI * ring.r) - 8} lengthAdjust="spacing">
                        {ring.desk}
                      </textPath>
                    </text>
                    <text className={css.phoneText} fontSize={FONT.phone}>
                      <textPath href={`#ring-${uid}-${i}`} textLength={Math.floor(2 * Math.PI * ring.r) - 8} lengthAdjust="spacing">
                        {ring.phone}
                      </textPath>
                    </text>
                  </g>
                </a>
              </svg>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
