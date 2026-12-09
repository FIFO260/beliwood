"use client";

// ============================================================
// components/home/HomeContact.tsx — scéna 7: „Napíš mi."
// ============================================================
// (koncept scéna 7 — Vandana „Let's connect") Obrie rozdelené písmo:
// „Napíš" vľavo hore, „mi." vpravo nižšie. Pod tým riadok s e-mailom
// a tlačidlom Kopírovať. V pozadí jemné línie ako kresba dreva, ktoré
// kurzor rozvlní (LineField, len full + myš; nie je to fotka).
//
// Je to KONTAKT na všeobecné otázky, nie objednávka (SPEC §14): žiadny
// formulár, žiadne „cenová ponuka", len e-mail.
//
// Kopírovanie: navigator.clipboard (vyžaduje HTTPS alebo localhost).
// Keď nejde, tlačidlo povie „Skopíruj ručne" a e-mail ostane označiteľný.
// Výsledok oznámi aj čítačke (aria-live).
// ============================================================

import { useEffect, useRef, useState } from "react";
import LineField from "@/components/fx/LineField";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";

const EMAIL = "info@beliwood.sk";

interface ContactT {
  contactLine1: string;
  contactLine2: string;
  contactNote: string;
  contactEmail: string;
  copy: string;
  copied: string;
  copyFailed: string;
  heroPlace: string;
}

export default function HomeContact({
  t,
  id,
  variant = "home",
}: {
  t: ContactT;
  id: string;
  /** "page" = stránka /kontakt: nadpis je hlavný nadpis stránky (h1) */
  variant?: "home" | "page";
}) {
  const Heading = variant === "page" ? "h1" : "h2";
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const ref = useRef<HTMLElement>(null);
  const { profile } = useMotion();

  // Pohyb (len full): „Napíš" prichádza zľava, „mi." sprava — presne
  // podľa scrollu (scrub); potom sa zdola vynorí riadok s e-mailom.
  // lite: jednoduché prelínanie. reduced / bez JS: všetko hneď viditeľné.
  useEffect(() => {
    const root = ref.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const ctx = gsap.context(() => {
      const box = root.querySelector("[data-contact-box]");
      if (profile === "lite") {
        gsap.from(["[data-contact-line]", box], {
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          clearProps: "opacity",
          scrollTrigger: { trigger: root, start: "top 75%", once: true },
        });
        return;
      }
      const slide = { trigger: root, start: "top bottom", end: "top 20%", scrub: 0.7, invalidateOnRefresh: true };
      gsap.fromTo("[data-contact-line='1']", { x: () => -window.innerWidth * 0.45 }, { x: 0, ease: "power2.out", scrollTrigger: slide });
      gsap.fromTo("[data-contact-line='2']", { x: () => window.innerWidth * 0.45 }, { x: 0, ease: "power2.out", scrollTrigger: slide });
      gsap.fromTo(
        box,
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "beli-out",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: box, start: "top 88%", once: true },
        },
      );
    }, root);
    return () => ctx.revert();
  }, [profile]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2400);
  };

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby="contact-title"
      // telefón (< 768 px): prirodzená výška (nie 100svh), bez horného odsadenia
      // (medzeru dáva `pb-section` sekcie „O mne" → jeden krok 60 px, nie dva
      // zrátané) — medzi „O mne" a „Napíš mi." bolo ~216 px prázdna (Filip 2026-12-09)
      className="relative flex flex-col justify-between gap-12 overflow-hidden px-gutter pt-0 pb-10 md:min-h-[100svh] md:gap-0 md:pt-[calc(var(--nav-h)+3rem)]"
    >
      {/* pozadie: abstraktné línie (nie fotka), rozvlnené kurzorom (len full + myš) */}
      <LineField toneVar="--muted" alpha={0.14} />

      <Heading id="contact-title" className="pointer-events-none relative text-giant font-medium">
        <span data-contact-line="1" className="block">
          {t.contactLine1}
        </span>
        <span data-contact-line="2" className="block text-right">
          {t.contactLine2}
        </span>
      </Heading>

      <div data-contact-box className="relative mt-0 ml-auto w-full max-w-xl md:mt-16">
        <dl className="rounded-md border border-line px-5">
          <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-6 py-4">
            <dt className="text-label text-muted">{t.contactEmail}</dt>
            <dd className="min-w-0">
              <a href={`mailto:${EMAIL}`} className="link-line truncate text-body text-fg select-all">
                {EMAIL}
              </a>
            </dd>
            <dd>
              <button
                type="button"
                onClick={copy}
                className="copy-btn rounded-full border border-line px-4 py-2 text-label transition-surface hover:border-fg"
              >
                {state === "copied" ? t.copied : state === "failed" ? t.copyFailed : t.copy}
              </button>
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-label text-muted">{t.contactNote}</p>
        {/* hlásenie pre čítačku obrazovky */}
        <p className="sr-only" aria-live="polite">
          {state === "copied" ? t.copied : state === "failed" ? t.copyFailed : ""}
        </p>
      </div>

      <p className="relative mt-0 text-label text-muted md:mt-16">[{t.heroPlace}]</p>
    </section>
  );
}
