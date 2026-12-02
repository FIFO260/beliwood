"use client";

// ============================================================
// components/work/WorkMotion.tsx — pohyb na detaile diela
// ============================================================
// Obal okolo celého detailu (server komponent stránky ostáva bez JS
// logiky). Podľa profilu pohybu:
//   full    — hlavná fotka sa pri scrolle jemne priblíži (1 → 1,06),
//             karta a texty prídu potichu, ďalšie fotky sa pri
//             príchode odhalia zdola (clip-path, raz celé),
//   lite    — len prelínanie textov a fotiek,
//   reduced — nič sa nehýbe.
// Bez JS je všetko hneď viditeľné (nič nie je skryté v CSS).
// Animujú sa len transform / opacity / clip-path.
// ============================================================

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";

export default function WorkMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const enter = root.querySelectorAll("[data-work-enter]");
      const photos = root.querySelectorAll<HTMLElement>("[data-work-photo]");
      if (profile === "lite") {
        gsap.fromTo(enter, { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.08, clearProps: "opacity" });
        photos.forEach((p) =>
          gsap.from(p, {
            opacity: 0,
            duration: 0.7,
            clearProps: "opacity",
            scrollTrigger: { trigger: p, start: "top 88%", once: true },
          }),
        );
        return;
      }
      // FULL 1) karta a texty v hero prídu potichu
      gsap.fromTo(
        enter,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.8, ease: "beli-out", stagger: 0.08, delay: 0.15, clearProps: "opacity,transform" },
      );
      // FULL 2) hlavná fotka sa pri scrolle jemne približuje
      const hero = root.querySelector("[data-hero-photo]");
      const heroImg = hero?.querySelector("[data-photo]");
      if (hero && heroImg) {
        gsap.to(heroImg, {
          scale: 1.06,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
        });
      }
      // FULL 3) ďalšie fotky sa pri príchode odhalia zdola nahor (raz celé)
      photos.forEach((p) =>
        gsap.fromTo(
          p,
          { clipPath: "inset(100% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.2,
            ease: "power3.inOut",
            clearProps: "clipPath",
            scrollTrigger: { trigger: p, start: "top 88%", once: true },
          },
        ),
      );
    }, root);
    return () => ctx.revert();
  }, [profile]);

  return <div ref={ref}>{children}</div>;
}
