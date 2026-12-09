"use client";

// ============================================================
// components/nav/Toggles.tsx — prepínače Pohyb (Motion) a Téma
// ============================================================
// Pohyb je role="switch" (čítačka povie „prepínač, zapnutý"), Téma je
// skupina troch prepínačov (radio) — Pôvodná · Tmavá · Svetlá.
// Voľba sa ukladá len v prehliadači návštevníka (localStorage
// bw-motion / bw-theme) — nie cookie, nič na server (/ochrana-udajov).
//
// Vzhľad (Filip 2026-12-09): obyčajné slová — žiadne pilulky, kapsuly,
// bodky ani rámy. Zapnuté / vybrané = tenké podčiarknutie, ostatné stlmené.
// ============================================================

import { useId, useSyncExternalStore } from "react";
import { useMotion } from "@/components/fx/MotionProvider";
import { DEFAULT_THEME, THEMES, THEME_KEY, isTheme, type Theme } from "@/lib/motion";

interface MotionToggleT {
  motion: string;
  motionOn: string;
  motionOff: string;
}

export function MotionToggle({ t, className = "" }: { t: MotionToggleT; className?: string }) {
  const { enabled, setEnabled } = useMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => setEnabled(!enabled)}
      // obyčajné slovo (Filip 2026-12-09): zapnuté = podčiarknuté a plné,
      // vypnuté = bez podčiarknutia a stlmené. Čítačka povie „prepínač, zapnutý".
      className={`nav-text inline-block cursor-pointer py-2 underline-offset-[0.45em] decoration-1 transition-opacity ${
        enabled ? "underline" : "opacity-60 hover:opacity-100"
      } ${className}`}
    >
      {t.motion}
      <span className="sr-only">: {enabled ? t.motionOn : t.motionOff}</span>
    </button>
  );
}

// ── Téma ──────────────────────────────────────────────────────
// TRI TÉMY (Filip 2026-12-08): Pôvodná · Tmavá · Svetlá v jednej
// sklenenej pilulke. Aktívna voľba má plnú akcentovú plochu
// (--accent-fill: limetka / tmavšia tehlová) s kontrastným textom.
//
// Prístupnosť: skupina SKUTOČNÝCH prepínačov <input type="radio">
// (role radiogroup cez <fieldset>). Prehliadač sám zariadi šípky
// (← → posunú voľbu), Tab vstúpi len na vybranú voľbu a čítačka
// povie „Téma, Pôvodná, prepínač 1 z 3, vybraté". Samotný kruh
// prepínača je skrytý (sr-only), viditeľný je len popisok <label>.
//
// Zdroj pravdy = <html data-theme>. Rovnaký vzor „store" ako pri
// pohybe: server a hydratácia vidia "original" (predvolená), potom
// skutočný stav z atribútu, ktorý nastavil hlavičkový skript.
const themeListeners = new Set<() => void>();
const readTheme = (): Theme => {
  const v = document.documentElement.dataset.theme;
  // bez atribútu (nová návšteva) platí predvolená Pôvodná
  return isTheme(v) ? v : DEFAULT_THEME;
};

interface ThemeToggleT {
  theme: string;
  themeOriginal: string;
  themeDark: string;
  themeLight: string;
}

export function ThemeToggle({
  t,
  className = "",
  full = false,
}: {
  t: ThemeToggleT;
  className?: string;
  /** cez celú šírku (mobilné menu) */
  full?: boolean;
}) {
  const theme = useSyncExternalStore(
    (fn) => {
      themeListeners.add(fn);
      // aj zmena atribútu zvonku (obnovenie témy po prepnutí jazyka,
      // components/fx/MotionProvider.tsx) musí prekresliť prepínač
      const mo = new MutationObserver(fn);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => {
        themeListeners.delete(fn);
        mo.disconnect();
      };
    },
    readTheme,
    () => DEFAULT_THEME,
  );
  // každý prepínač na stránke (počítač + mobilné menu) potrebuje vlastný
  // „name" skupiny, inak by ich prehliadač bral ako jednu skupinu.
  // useId = rovnaké ID na serveri aj v prehliadači (počítadlo v module by
  // sa líšilo → chyba hydratácie).
  const name = `bw-theme-${useId()}`;

  const choose = (next: Theme) => {
    // setAttribute (nie dataset.theme =): React Compiler nedovolí meniť
    // objekt zvonku komponentu priamym priradením
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // bez úložiska platí voľba len do obnovenia stránky
    }
    themeListeners.forEach((fn) => fn());
  };

  const labels: Record<Theme, string> = {
    original: t.themeOriginal,
    dark: t.themeDark,
    light: t.themeLight,
  };

  return (
    <fieldset className={`${full ? "flex w-full flex-wrap" : "inline-flex"} nav-text items-center gap-5 ${className}`}>
      <legend className="sr-only">{t.theme}</legend>
      {THEMES.map((value) => {
        const active = theme === value;
        return (
          <label
            key={value}
            // obyčajné slová (Filip 2026-12-09): vybraná téma = podčiarknutie,
            // ostatné bez podčiarknutia (nie stlmené — kontrast nad svetlou fotkou); žiadne pilulky
            className={`relative inline-block cursor-pointer py-2 underline-offset-[0.45em] decoration-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text ${
              active ? "underline" : "hover:underline"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={value}
              checked={active}
              onChange={() => choose(value)}
              className="sr-only"
            />
            {labels[value]}
          </label>
        );
      })}
    </fieldset>
  );
}
