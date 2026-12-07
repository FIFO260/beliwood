"use client";

// ============================================================
// components/home/materials/GrainWords.tsx — PROTOTYP A „kresba v písmenách"
// ============================================================
// Obrí názov druhu VYPLNENÝ jeho vlastnou kresbou (background-clip: text).
// Viac druhov sa skladá pod seba, každý so svojou kresbou.
//
// Pripnutý režim (full, široké okno), so scrollom:
//  - písmená prídu natiahnuté a rozostúpené hore/dole ako vlákna dreva
//    a „zrastú" do slova (po druhoch, jeden po druhom),
//  - kresba v písmenách pomaly tečie po vlákne (zhora nadol).
// Aby kresba ostala SÚVISLÁ cez celé slovo aj keď sa písmená hýbu, každé
// písmeno dostane vlastné pozadie — tú istú fotku posunutú o svoju polohu
// v slove (inak by mal každý znak „vlastný kúsok" fotky).
//
// Bez JS / reduced / lite: celé slovo má jedno pozadie (CSS), stojí.
// ============================================================

import { useRef } from "react";
import { fitGiant } from "@/components/ui/fitGiant";
import { useSceneMotion } from "./useSceneMotion";
import type { MaterialItem, MaterialLabels } from "./types";
import css from "./scene.module.css";

/** Veľkosť písma: obrie, ale celé slovo sa vojde do šírky A všetky druhy do výšky. */
function wordSize(name: string, n: number): string {
  const len = Array.from(name).length;
  if (n === 1) {
    // jeden druh: smie sa zalomiť po slovách („Dub / bahenný"); výška ≤ ~70 % obrazovky
    const words = name.split(/\s+/).length;
    return `min(${fitGiant(name)}, calc(70svh / ${(words * 0.9).toFixed(2)}))`;
  }
  // viac druhov: každý na jeden riadok, spolu sa vojdú do výšky
  return `min(var(--text-giant), calc((100vw - 2 * var(--gutter)) / ${(len * 0.58).toFixed(2)}), calc(72svh / ${(n * 0.95).toFixed(2)}))`;
}

export default function GrainWords({ items, labels }: { items: MaterialItem[]; labels: MaterialLabels }) {
  const rootRef = useRef<HTMLElement>(null);
  const n = items.length;

  useSceneMotion(rootRef, n, (tl, root) => {
    const words = [...root.querySelectorAll<HTMLElement>("[data-grain-word]")];
    // každé písmeno: vlastné pozadie = tá istá fotka, posunutá o polohu písmena v slove
    const setups = words.map((word) => {
      const chars = [...word.querySelectorAll<HTMLElement>("[data-ch]")];
      word.classList.add(css.split);
      const box = word.getBoundingClientRect();
      const url = word.dataset.grain!;
      // „cover" na rozmer slova; pomer fotky z dát (prototyp: portrétne 3:4, ak chýba)
      const ratio = Number(word.dataset.ratio) || 4 / 3;
      const crop = JSON.parse(word.dataset.crop || '{"x":0.5,"y":0.5,"zoom":1}') as { x: number; y: number; zoom: number };
      // rovnaký výrez ako statický režim (CSS): šírka × priblíženie, stred výrezu v strede slova
      const bgW = Math.max(box.width, box.height / ratio) * crop.zoom;
      const bgH = bgW * ratio;
      const baseX = box.width / 2 - crop.x * bgW;
      const baseY = box.height / 2 - crop.y * bgH;
      // kresba tečie po vlákne len kúsok okolo výrezu (±6 % výšky fotky),
      // inak by do písmen vtiekol dvor okolo kmeňa
      const travel = bgH * 0.12;
      const place = chars.map((c) => {
        const r = c.getBoundingClientRect();
        return { c, x: r.left - box.left, y: r.top - box.top };
      });
      for (const { c } of place) {
        c.style.backgroundImage = `url("${url}")`;
        c.style.backgroundSize = `${bgW}px ${bgH}px`;
      }
      const apply = (d: number) => {
        // d: 0 → 1 = kresba sa posunie zhora nadol (o `travel`, okolo výrezu)
        const offY = baseY + travel * (d - 0.5);
        for (const { c, x, y } of place) c.style.backgroundPosition = `${baseX - x}px ${offY - y}px`;
      };
      apply(0.5);
      return { word, chars, apply };
    });

    // časová os: každý druh má svoj úsek; skladanie v prvej polovici úseku
    const seg = 1 / n;
    setups.forEach(({ chars, apply }, i) => {
      const t0 = i * seg;
      tl.fromTo(
        chars,
        {
          // vlákna: striedavo nahor / nadol, natiahnuté do výšky a úzke
          yPercent: (k: number) => (k % 2 ? -1 : 1) * (60 + (k % 3) * 25),
          scaleY: 2.2,
          scaleX: 0.35,
          opacity: 0,
          transformOrigin: "50% 50%",
        },
        { yPercent: 0, scaleY: 1, scaleX: 1, opacity: 1, ease: "power2.out", duration: seg * 0.55, stagger: { each: (seg * 0.25) / chars.length, from: "random" } },
        t0,
      );
      // kresba tečie počas celého scrollu (pre každý druh rovnako)
      const flow = { d: 0 };
      tl.to(flow, { d: 1, duration: 1, onUpdate: () => apply(flow.d) }, 0);
    });

    return () => {
      for (const { word, chars } of setups) {
        word.classList.remove(css.split);
        for (const c of chars) c.removeAttribute("style");
      }
    };
  });

  return (
    <section ref={rootRef} aria-label={labels.section} className={`${css.scene} px-gutter`}>
      <a href={labels.overviewHref} data-reveal className={`${css.sectionLabel} text-label text-muted hover:text-fg`}>
        [{labels.section}]
      </a>
      <ul className={css.wordList}>
        {items.map((it) => (
          <li key={it.key} data-reveal>
            <a href={it.href} className={css.wordLink}>
              <span
                data-grain-word
                data-grain={it.grain}
                data-ratio={it.ratio}
                className={css.grainWord}
                data-crop={JSON.stringify(it.crop)}
                style={{
                  backgroundImage: `url("${it.grain}")`,
                  // výrez kresby: priblíženie a stred (bez JS aj v statickom režime)
                  backgroundSize: `${it.crop.zoom * 100}% auto`,
                  backgroundPosition: `${it.crop.x * 100}% ${it.crop.y * 100}%`,
                  fontSize: wordSize(it.name, n),
                  whiteSpace: n > 1 ? "nowrap" : undefined,
                }}
              >
                {/* písmená zoskupené po slovách: zalomiť sa smie len medzi slovami */}
                {it.name.split(/(\s+)/).map((part, w) =>
                  /^\s+$/.test(part) ? (
                    <span key={w}> </span>
                  ) : (
                    <span key={w} className={css.wordChunk}>
                      {Array.from(part).map((ch, i) => (
                        <span key={i} data-ch className={css.ch}>
                          {ch}
                        </span>
                      ))}
                    </span>
                  ),
                )}
              </span>
              {(it.character || it.sample) && (
                <span className={`${css.wordMeta} text-label text-muted`}>
                  {it.character && `[${it.character}]`} {it.sample && `[${labels.sample}]`}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
