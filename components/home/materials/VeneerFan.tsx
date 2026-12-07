"use client";

// ============================================================
// components/home/materials/VeneerFan.tsx — PROTOTYP B „vzorkovník dýh"
// ============================================================
// Úzke zvislé pásy kresby ako listy dýhy z jedného kmeňa: každý druh má
// niekoľko listov z TEJ ISTEJ fotky, každý druhý zrkadlovo otočený
// („bookmatch" — tak sa dýha naozaj skladá). Názov druhu je na hrane
// prvého listu.
//
// Pripnutý režim (full, široké okno), so scrollom:
//  - listy sú najprv zložené v strede ako zatvorený vejár a otvárajú sa
//    do radu,
//  - potom sa po druhoch „otvorí" jeden list na celú kresbu.
// Myš / klávesnica (aj bez JS): prejdenie alebo fokus otvorí list.
// Dotyk: prvé ťuknutie list otvorí, druhé prejde na stránku druhu.
// Otváranie je clip-path (pravidlo pohybu: len transform, opacity,
// clip-path) — list má šírku celej kresby, vidno z neho len pás.
// ============================================================

import { useRef } from "react";
import { useSceneMotion } from "./useSceneMotion";
import type { MaterialItem, MaterialLabels } from "./types";
import css from "./scene.module.css";

interface Leaf {
  item: MaterialItem;
  /** prvý list druhu nesie názov, je v poradí klávesnice */
  first: boolean;
  mirror: boolean;
}

/** Listov na druh: jeden druh = 7 (pekný vejár), viac druhov spolu ~9–12. */
const leavesPer = (n: number) => (n === 1 ? 7 : Math.max(2, Math.round(10 / n)));

export default function VeneerFan({ items, labels }: { items: MaterialItem[]; labels: MaterialLabels }) {
  const rootRef = useRef<HTMLElement>(null);
  const n = items.length;
  const k = leavesPer(n);
  const leaves: Leaf[] = items.flatMap((item) => Array.from({ length: k }, (_, j) => ({ item, first: j === 0, mirror: j % 2 === 1 })));
  const L = leaves.length;

  const mode = useSceneMotion(rootRef, n, (tl, root) => {
    const els = [...root.querySelectorAll<HTMLElement>("[data-leaf]")];
    const row = root.querySelector<HTMLElement>("[data-row]")!;
    const s = row.clientWidth / L; // šírka jedného pásu v px
    const c = (L - 1) / 2;
    // 1) zatvorený vejár → rad (prvých ~45 % scrollu)
    tl.fromTo(
      els,
      {
        x: (i: number) => (c - i) * s,
        rotation: (i: number) => (i - c) * 7,
        transformOrigin: "50% 118%",
      },
      { x: 0, rotation: 0, duration: 0.45, ease: "power2.inOut", stagger: { each: 0.01, from: "center" } },
      0,
    );
    // 2) po druhoch otvoriť stredný list druhu na celú kresbu a zase zavrieť;
    //    posledný ostane otvorený (scéna sa uvoľní s otvorenou kresbou)
    const seg = 0.55 / n;
    items.forEach((_, i) => {
      const leaf = els[i * k + Math.floor(k / 2)];
      const t0 = 0.45 + i * seg;
      tl.fromTo(leaf, { "--scroll-open": 0 }, { "--scroll-open": 1, duration: seg * 0.45, ease: "power2.out" }, t0);
      if (i < n - 1) tl.to(leaf, { "--scroll-open": 0, duration: seg * 0.35, ease: "power2.in" }, t0 + seg * 0.6);
    });
  });

  // dotyk: prvé ťuknutie otvorí list, druhé otvorí stránku (bez JS: rovno stránka)
  const onLeafClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const a = e.currentTarget;
    if (a.dataset.open === "1") return;
    e.preventDefault();
    rootRef.current?.querySelectorAll<HTMLElement>("[data-leaf][data-open]").forEach((x) => delete x.dataset.open);
    a.dataset.open = "1";
  };

  return (
    <section ref={rootRef} aria-label={labels.section} className={`${css.scene} ${css.veneerScene} px-gutter`} data-mode={mode}>
      <a href={labels.overviewHref} data-reveal className={`${css.sectionLabel} text-label text-muted hover:text-fg`}>
        [{labels.section}]
      </a>
      <div data-row data-reveal className={css.veneer} style={{ "--leaves": L } as React.CSSProperties}>
        {leaves.map((leaf, i) => (
          <a
            key={`${leaf.item.key}-${i}`}
            href={leaf.item.href}
            data-leaf
            className={css.leaf}
            style={{ "--i": i } as React.CSSProperties}
            // názov a poradie klávesnice len na prvom liste druhu; ostatné sú tá istá stránka
            aria-label={leaf.first ? leaf.item.name : undefined}
            aria-hidden={leaf.first ? undefined : true}
            tabIndex={leaf.first ? undefined : -1}
            onClick={onLeafClick}
          >
            <span
              className={css.leafImg}
              data-mirror={leaf.mirror || undefined}
              style={{
                backgroundImage: `url("${leaf.item.grain}")`,
                backgroundSize: `${leaf.item.crop.zoom * 100}% auto`,
                backgroundPosition: `${leaf.item.crop.x * 100}% ${leaf.item.crop.y * 100}%`,
              }}
            />
            {leaf.first && (
              <span className={`${css.leafName} text-label`}>
                {leaf.item.name}
                {leaf.item.character && ` [${leaf.item.character}]`}
                {leaf.item.sample && ` [${labels.sample}]`}
              </span>
            )}
          </a>
        ))}
      </div>
    </section>
  );
}
