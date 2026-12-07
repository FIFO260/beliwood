"use client";

// ============================================================
// components/nav/Toggles.tsx — prepínače Pohyb (Motion) a Téma
// ============================================================
// Oba sú role="switch" (prístupnosť: čítačka povie „prepínač, zapnutý").
// Voľba sa ukladá len v prehliadači návštevníka (localStorage
// bw-motion / bw-theme) — nie cookie, nič na server (/ochrana-udajov).
//
// Vzhľad podľa konceptu (Vandana): Pohyb = guľôčka v kapsule; je to
// jediný zaoblený prvok webu, zámerne — pripomína fyzický vypínač.
// ============================================================

import { useSyncExternalStore } from "react";
import { useMotion } from "@/components/fx/MotionProvider";
import { THEME_KEY } from "@/lib/motion";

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
      className={`group inline-flex items-center gap-2.5 rounded-full border border-current/30 py-2 pr-2.5 pl-4 text-label transition-surface hover:border-current/70 ${className}`}
    >
      <span>{t.motion}</span>
      {/* kapsula 30×16 px; guľôčka sa posúva (len transform → plynulé) */}
      <span
        aria-hidden
        className="relative inline-block h-4 w-[30px] rounded-full border border-current/60"
      >
        <span
          className={`absolute top-1/2 left-[2px] h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-current transition-transform duration-300 ease-out-expo ${
            enabled ? "translate-x-[14px]" : "translate-x-0 opacity-50"
          }`}
        />
      </span>
      <span className="sr-only">{enabled ? t.motionOn : t.motionOff}</span>
    </button>
  );
}

// ── Téma ──────────────────────────────────────────────────────
// Zdroj pravdy = <html data-theme>. Rovnaký vzor „store" ako pri pohybe:
// server a hydratácia vidia "dark" (predvolená), potom skutočný stav.
const themeListeners = new Set<() => void>();
const readTheme = () =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

interface ThemeToggleT {
  theme: string;
  themeDark: string;
  themeLight: string;
}

export function ThemeToggle({ t, className = "" }: { t: ThemeToggleT; className?: string }) {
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
    () => "dark" as const,
  );
  const light = theme === "light";

  const toggle = () => {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // bez úložiska platí voľba len do obnovenia stránky
    }
    themeListeners.forEach((fn) => fn());
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={light}
      onClick={toggle}
      className={`inline-flex items-center gap-2 rounded-full border border-current/30 px-4 py-2 text-label transition-surface hover:border-current/70 ${className}`}
    >
      {/* krúžok = vzorka témy: plný (svetlá) / obrys (tmavá).
          currentColor → sedí nad fotkou aj na pozadí stránky */}
      <span
        aria-hidden
        className={`inline-block h-2.5 w-2.5 rounded-full border border-current transition-surface ${light ? "bg-current" : "bg-transparent"}`}
      />
      <span>
        <span className="sr-only">{t.theme}: </span>
        {light ? t.themeLight : t.themeDark}
      </span>
    </button>
  );
}
