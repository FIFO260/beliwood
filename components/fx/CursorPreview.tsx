"use client";

// ============================================================
// components/fx/CursorPreview.tsx — malá fotka, ktorá sleduje kurzor
// ============================================================
// Použitie: odkaz „Ďalšie dielo" na konci detailu (Filip 2026-12-01).
// Keď je myš nad odkazom, vedľa kurzora pláva malá fotka ďalšieho
// diela. NIE JE to vlastný kurzor (DESIGN.md ho zakazuje) — systémový
// kurzor ostáva, fotka je len náhľad za ním.
//
// Kedy beží: LEN profil full a zariadenie s myšou (hover + jemný
// ukazovateľ). Inak sa fotka vôbec nevykreslí (lite, dotyk, reduced,
// bez JS) a odkaz je obyčajný odkaz.
//
// Plynulosť: pohyb cez gsap.quickTo na transform (x, y) — bez
// prepočtu rozloženia; fotka má pointer-events: none, takže nikdy
// „nezachytí" klik.
// ============================================================

import { useEffect, useRef, useSyncExternalStore } from "react";
import Photo from "@/components/ui/Photo";
import type { PhotoFrameMeta } from "@/lib/works";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";

// „Má zariadenie myš?" ako store pre useSyncExternalStore (ako
// SelectedWorks) — bez setState v efekte.
const FINE = "(hover: hover) and (pointer: fine)";
const subscribeFine = (fn: () => void) => {
  const q = window.matchMedia(FINE);
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
};
const readFine = () => window.matchMedia(FINE).matches;

export default function CursorPreview({
  img,
  frame = null,
  children,
  className = "",
}: {
  /** rámovanie fotky (tvar rámu z orientácie fotky, lib/photoFrame.ts) */
  frame?: PhotoFrameMeta | null;
  /** fotka náhľadu; null → žiadny náhľad */
  img: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();
  // myš sa zisťuje až v prehliadači (server a hydratácia vidia false)
  const fine = useSyncExternalStore(subscribeFine, readFine, () => false);

  const on = profile === "full" && fine && !!img;

  useEffect(() => {
    const area = areaRef.current;
    const float = floatRef.current;
    if (!on || !area || !float) return;
    setupGsap();
    // quickTo = jedna pripravená animácia, ktorej len meníme cieľ
    const toX = gsap.quickTo(float, "x", { duration: 0.6, ease: "power3.out" });
    const toY = gsap.quickTo(float, "y", { duration: 0.6, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      toX(e.clientX - r.left);
      toY(e.clientY - r.top);
    };
    const enter = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      // prvý pohyb bez dobiehania (fotka sa nezjaví v rohu)
      gsap.set(float, { x: e.clientX - r.left, y: e.clientY - r.top });
      gsap.to(float, { opacity: 1, scale: 1, duration: 0.4, ease: "power3.out" });
    };
    const leave = () => gsap.to(float, { opacity: 0, scale: 0.85, duration: 0.3, ease: "power2.out" });
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerenter", enter);
    area.addEventListener("pointerleave", leave);
    return () => {
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerenter", enter);
      area.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(float);
    };
  }, [on]);

  return (
    <div ref={areaRef} className={`relative ${className}`}>
      {children}
      {on && img && (
        <div
          ref={floatRef}
          aria-hidden
          // ľavý horný roh = kurzor; posun o -50 % → kurzor v strede fotky
          className="pointer-events-none absolute top-0 left-0 z-10 w-[clamp(9rem,16vw,15rem)] opacity-0"
          style={{ transform: "scale(0.85)" }}
        >
          <div className="-translate-x-1/2 -translate-y-1/2">
            {/* rovnaká Photo ako na webe → tvar a výrez/celá fotka z photoFrame */}
            <Photo
              src={img}
              alt=""
              soonLabel=""
              labelPlacement="none"
              surface="plain"
              place="card"
              frame={frame}
              aspect="4 / 5"
              sizes="15rem"
            />
          </div>
        </div>
      )}
    </div>
  );
}
