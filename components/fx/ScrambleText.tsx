"use client";

// ============================================================
// components/fx/ScrambleText.tsx — písmená sa na chvíľu „prehádžu"
// ============================================================
// Inšpirácia: vandanar.design. Pri prejdení myšou (alebo keď sa zmení
// `playKey`) sa písmená na ~0,45 s nahradia náhodnými a postupne zľava
// doprava „zapadnú" na správne miesto.
//
// Prístupnosť: čítačka obrazovky číta skrytý skutočný text (sr-only);
// prehadzovaná verzia je aria-hidden. Vyhľadávače vidia skutočný text,
// pretože server vykreslí rovnaký text aj do viditeľnej vrstvy.
//
// Beží len v profile "full" a s myšou (pri dotyku nie je „hover").
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { useMotion } from "./MotionProvider";

// Náhodné znaky aj s diakritikou — ladia s jazykmi webu.
const GLYPHS = "ABCDEFGHIJKLMNOPRSTUVZáčďéíľňóôřšťúýžąęłśźż0123456789";

interface Props {
  text: string;
  /** zmena čísla spustí prehadzovanie aj bez hoveru (napr. nové dielo) */
  playKey?: number;
  /** prehadzovať aj pri hoveri nad rodičom s triedou .group */
  hover?: boolean;
  className?: string;
}

export default function ScrambleText({ text, playKey, hover = true, className = "" }: Props) {
  const [shown, setShown] = useState(text);
  const raf = useRef(0);
  const { profile } = useMotion();

  const play = useCallback(() => {
    if (profile !== "full") return;
    cancelAnimationFrame(raf.current);
    const start = performance.now();
    const duration = 450;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const settled = Math.floor(p * text.length);
      // medzery a interpunkcia ostávajú, aby slová nemenili tvar
      setShown(
        text
          .split("")
          .map((ch, i) =>
            i < settled || /[\s.,'’-]/.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0],
          )
          .join(""),
      );
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [profile, text]);

  // spustenie zvonka (napr. pri prepnutí na ďalšie dielo)
  useEffect(() => {
    if (playKey !== undefined) play();
  }, [playKey, play]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onEnter = hover
    ? () => {
        if (window.matchMedia("(pointer: fine)").matches) play();
      }
    : undefined;

  return (
    <span className={className} onPointerEnter={onEnter}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{profile === "full" ? shown : text}</span>
    </span>
  );
}
