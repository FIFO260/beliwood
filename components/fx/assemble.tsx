"use client";

// ============================================================
// components/fx/assemble.tsx — „skladanie" písmen ako v hero
// ============================================================
// Efekt z BELIWOOD na domovskej stránke (podľa eladiodieste.com):
// písmená sa zjavia NATIAHNUTÉ do výšky a úzke a postupne „dosadnú"
// na svoj tvar. Používajú ho: nadpisy stránok (PageTitle), scéna
// „Ahoj, som …" (HomeAbout) a 404.
//
// Dve časti:
//  1) <Letters text> — rozdelí text na <span class="ch"> po písmenách.
//     Čítačka obrazovky prečíta celý text (sr-only), rozdelené písmená
//     sú pre ňu skryté (aria-hidden) — inak by hláskovala „P o r t…".
//  2) assembleChars(chars, opts) — samotná animácia (len profil full).
//
// Bez JS / profil reduced: písmená sú hneď viditeľné. Ak rodič nesie
// atribút data-assemble, CSS ich v profiloch full/lite skryje už pred
// prvým vykreslením (žiadne „bliknutie") a poistka v globals.css ich
// po 2,5 s ukáže, aj keby animácia nezbehla.
// ============================================================

import { gsap } from "./gsap";

export function Letters({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {/* Písmená sú zoskupené po SLOVÁCH (inline-block, nowrap): bez toho
            by prehliadač mohol zalomiť riadok medzi ľubovoľnými dvoma
            písmenami („bahenn / ý"). Zalamuje sa len na medzerách. */}
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {/* Array.from: rozdelí správne aj znaky mimo základnej roviny */}
              {Array.from(word).map((ch, i) => (
                <span key={i} className="ch inline-block">
                  {ch}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * Animácia skladania. `trigger` = prvok pre ScrollTrigger (spustí sa
 * raz pri príchode); bez neho sa spustí hneď (nadpis na vrchu stránky).
 */
export function assembleChars(
  chars: ArrayLike<Element>,
  opts: { trigger?: Element | null; delay?: number; stagger?: number } = {},
) {
  return gsap.fromTo(
    chars,
    { opacity: 0, scaleX: 0.35, scaleY: 1.9, transformOrigin: "50% 100%" },
    {
      opacity: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 1.1,
      ease: "expo.out",
      stagger: opts.stagger ?? 0.045,
      delay: opts.delay ?? 0,
      clearProps: "transform,opacity",
      ...(opts.trigger ? { scrollTrigger: { trigger: opts.trigger, start: "top 82%", once: true } } : {}),
    },
  );
}

/** Profil lite: písmená sa len prelínajú (bez pohybu). */
export function fadeChars(chars: ArrayLike<Element>, trigger?: Element | null) {
  return gsap.fromTo(
    chars,
    { opacity: 0 },
    {
      opacity: 1,
      duration: 0.6,
      ease: "power1.out",
      clearProps: "opacity",
      ...(trigger ? { scrollTrigger: { trigger, start: "top 85%", once: true } } : {}),
    },
  );
}
