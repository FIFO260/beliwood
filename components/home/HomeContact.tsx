"use client";

// ============================================================
// components/home/HomeContact.tsx — scéna 7: „Napíš mi."
// ============================================================
// (koncept scéna 7 — Vandana „Let's connect") Obrie rozdelené písmo:
// „Napíš" vľavo hore, „mi." vpravo nižšie. Pod tým riadok s e-mailom
// a tlačidlom Kopírovať. V pozadí jemné línie ako kresba dreva, ktoré
// kurzor rozvíri (StirCanvas mode="field", len full + myš).
//
// Je to KONTAKT na všeobecné otázky, nie objednávka (SPEC §14): žiadny
// formulár, žiadne „cenová ponuka", len e-mail.
//
// Kopírovanie: navigator.clipboard (vyžaduje HTTPS alebo localhost).
// Keď nejde, tlačidlo povie „Skopíruj ručne" a e-mail ostane označiteľný.
// Výsledok oznámi aj čítačke (aria-live).
// ============================================================

import { useState } from "react";
import StirCanvas from "@/components/fx/StirCanvas";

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

export default function HomeContact({ t, id }: { t: ContactT; id: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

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
      id={id}
      aria-labelledby="contact-title"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-gutter pt-[calc(var(--nav-h)+3rem)] pb-10"
    >
      {/* pozadie: abstraktné línie, rozvírené kurzorom (len full + myš) */}
      <StirCanvas mode="field" toneVar="--muted" alpha={0.14} />

      <h2 id="contact-title" className="pointer-events-none relative text-giant font-medium">
        <span className="block">{t.contactLine1}</span>
        <span className="block text-right">{t.contactLine2}</span>
      </h2>

      <div className="relative mt-16 ml-auto w-full max-w-xl">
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
                className="rounded-full border border-line px-4 py-2 text-label transition-surface hover:border-fg"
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

      <p className="relative mt-16 text-label text-muted">[{t.heroPlace}]</p>
    </section>
  );
}
