"use client";

// ============================================================
// components/home/materials/GrowthRings.tsx — PROTOTYP C „letokruhy"
// ============================================================
// Priečny rez kmeňom: v strede kruh s kresbou dreva, okolo nepravidelné
// tenké letokruhy a na niektorých letokruhoch beží názov druhu (textPath).
// Každý textový letokruh je odkaz na stránku druhu.
//
// Pripnutý režim (full, široké okno), so scrollom:
//  - letokruhy RASTÚ zo stredu von (jeden po druhom, ako rastie strom),
//  - kruh s kresbou sa zväčší,
//  - textové letokruhy sa mierne otáčajú (striedavo opačným smerom).
// Bez JS / reduced: hotový rez stojí. Na telefóne je rez širší ako
// obrazovka (letokruhy pretekajú cez okraje) a len sa raz zjaví.
// ============================================================

import { useId, useRef } from "react";
import { useSceneMotion } from "./useSceneMotion";
import type { MaterialItem, MaterialLabels } from "./types";
import css from "./scene.module.css";

const DISC = 150; // polomer kruhu s kresbou (jednotky SVG, rez má polomer 500)
const OUTER = 490;
const FONT = 30;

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

interface TextRing {
  item: MaterialItem;
  r: number;
  text: string;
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
    const r = inner + i * step;
    const one = `${label(item)}   ·   `;
    // koľkokrát sa text zmestí na obvod (odhad šírky písma 0,55 em)
    const times = Math.max(1, Math.floor((2 * Math.PI * r) / (Array.from(one).length * FONT * 0.55)));
    return { item, r, text: one.repeat(times), muted };
  });
}

export default function GrowthRings({ items, labels }: { items: MaterialItem[]; labels: MaterialLabels }) {
  const rootRef = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const n = items.length;
  const radii = ringRadii();
  const rings = textRings(items, labels.sample);
  const discItem = items[0];

  useSceneMotion(rootRef, n, (tl, root) => {
    const thin = [...root.querySelectorAll<SVGCircleElement>("[data-ring]")];
    const texts = [...root.querySelectorAll<SVGGElement>("[data-text-ring]")];
    const disc = root.querySelector<SVGGElement>("[data-disc]");
    // 1) kruh s kresbou sa zväčší
    if (disc) tl.fromTo(disc, { scale: 0.35, svgOrigin: "0 0" }, { scale: 1, duration: 0.35, ease: "power2.out" }, 0);
    // 2) letokruhy rastú zo stredu von, jeden po druhom
    tl.fromTo(
      thin,
      { scale: 0.2, opacity: 0, svgOrigin: "0 0" },
      { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out", stagger: 0.55 / thin.length },
      0.05,
    );
    // 3) textové letokruhy vyrastú a otáčajú sa striedavo opačne počas celého scrollu
    texts.forEach((g, i) => {
      const dir = i % 2 ? -1 : 1;
      tl.fromTo(g, { scale: 0.4, opacity: 0, svgOrigin: "0 0" }, { scale: 1, opacity: 1, duration: 0.3, ease: "power2.out" }, 0.15 + i * 0.12);
      tl.fromTo(g, { rotation: -14 * dir, svgOrigin: "0 0" }, { rotation: 10 * dir, duration: 1, ease: "none" }, 0);
    });
  });

  return (
    <section ref={rootRef} aria-label={labels.section} className={`${css.scene} ${css.ringScene} px-gutter`}>
      <a href={labels.overviewHref} data-reveal className={`${css.sectionLabel} text-label text-muted hover:text-fg`}>
        [{labels.section}]
      </a>
      <svg data-reveal className={css.rings} viewBox="-500 -500 1000 1000" role="group" aria-label={labels.section}>
        <defs>
          <clipPath id={`disc-${uid}`}>
            <circle r={DISC} />
          </clipPath>
          {rings.map((ring, i) => (
            <path key={i} id={`ring-${uid}-${i}`} d={circlePath(ring.r)} fill="none" />
          ))}
        </defs>
        {/* tenké letokruhy (dekor) */}
        <g className={css.thinRings} aria-hidden>
          {radii.map((r, i) => (
            <circle key={i} data-ring r={r} fill="none" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        {/* stred: kresba prvého druhu v kruhu */}
        {discItem && (
          <a href={discItem.href} aria-label={discItem.name}>
            <g data-disc>
              <image
                href={discItem.grain}
                // výrez: fotka zväčšená tak, aby stred výrezu bol v strede kruhu
                x={-discItem.crop.x * DISC * 2 * discItem.crop.zoom}
                y={-discItem.crop.y * DISC * 2 * discItem.crop.zoom * discItem.ratio}
                width={DISC * 2 * discItem.crop.zoom}
                height={DISC * 2 * discItem.crop.zoom * discItem.ratio}
                preserveAspectRatio="none"
                clipPath={`url(#disc-${uid})`}
                className={css.discImg}
              />
              <circle r={DISC} fill="none" className={css.discEdge} vectorEffect="non-scaling-stroke" />
            </g>
          </a>
        )}
        {/* názvy na letokruhoch — každý je odkaz na svoj druh */}
        {rings.map((ring, i) => (
          <a key={i} href={ring.item.href} aria-label={ring.muted ? undefined : ring.item.name} aria-hidden={ring.muted || undefined} tabIndex={ring.muted ? -1 : undefined}>
            <g data-text-ring className={ring.muted ? css.ringTextMuted : css.ringText}>
              <text fontSize={FONT}>
                <textPath href={`#ring-${uid}-${i}`} textLength={Math.floor(2 * Math.PI * ring.r) - 8} lengthAdjust="spacing">
                  {ring.text}
                </textPath>
              </text>
            </g>
          </a>
        ))}
      </svg>
    </section>
  );
}
