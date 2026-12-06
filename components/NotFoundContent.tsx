"use client";

// ============================================================
// components/NotFoundContent.tsx — 404 vo vnútri webu (jazyk + pohyb)
// ============================================================
// not-found.tsx nedostáva `params`, takže jazyk zistíme v prehliadači
// z URL (useParams). Vzhľad je v components/notfound/NotFoundView.
//
// Pohyb (len profil full): „40" príde zľava, „4" sprava, text potom
// potichu zdola. lite: prelínanie. reduced / bez JS: hneď na mieste.
// ============================================================

import { useLayoutEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { isLocale } from "@/lib/lang";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";
import NotFoundView, { type NotFoundTexts } from "@/components/notfound/NotFoundView";

export default function NotFoundContent({ texts }: { texts: Record<"sk" | "en" | "de" | "pl", NotFoundTexts> }) {
  // useParams() vráti parametre aktuálnej URL, napr. { lang: "en" }
  const params = useParams<{ lang?: string }>();
  const lang = params.lang && isLocale(params.lang) ? params.lang : "sk";
  const ref = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      if (profile === "lite") {
        gsap.fromTo("[data-nf]", { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.1, clearProps: "opacity" });
        return;
      }
      const ease = "expo.out";
      gsap.fromTo("[data-nf='left']", { xPercent: -40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.2, ease, clearProps: "all" });
      gsap.fromTo("[data-nf='right']", { xPercent: 40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.2, ease, delay: 0.08, clearProps: "all" });
      gsap.fromTo(
        "[data-nf='rest']",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.8, ease: "beli-out", delay: 0.5, clearProps: "all" },
      );
    }, root);
    return () => ctx.revert();
  }, [profile]);

  return (
    // overflow-x-clip: číslice prichádzajú spoza okraja
    <div ref={ref} className="overflow-x-clip">
      <NotFoundView t={texts[lang]} homeHref={`/${lang}`} />
    </div>
  );
}
