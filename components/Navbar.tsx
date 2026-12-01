"use client";

// ============================================================
// components/Navbar.tsx — hlavná navigácia (minimálna lišta)
// ============================================================
// DESIGN.md → Navigation:
//  - Počítač: vľavo BELIWOOD, vpravo Portfólio · Materiály · O mne ·
//    Kontakt, jazyky, Téma a Pohyb. Pri scrolle DOLE sa lišta schová
//    (nezavadzia fotkám), pri scrolle HORE sa vráti.
//  - Mobil: BELIWOOD + „Menu" → menu cez celú obrazovku.
//
// Mobilné menu je postavené na <details>/<summary>: prehliadač ho vie
// otvoriť a zavrieť aj BEZ JavaScriptu (pravidlo: obsah bez JS).
// JS len pridá zatvorenie klávesom Esc a po kliknutí na odkaz.
// ============================================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import { SALES_ENABLED } from "@/lib/features";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { MotionToggle, ThemeToggle } from "@/components/nav/Toggles";

interface NavT {
  home: string;
  wood: string;
  kolekcia: string;
  about: string;
  contact: string;
  cartLabel: string;
  menuLabel: string;
}
interface UiT {
  menu: string;
  close: string;
  mainNav: string;
  home: string;
  theme: string;
  themeDark: string;
  themeLight: string;
  motion: string;
  motionOn: string;
  motionOff: string;
  language: string;
}

export default function Navbar({ t, ui, lang }: { t: NavT; ui: UiT; lang: string }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  // košík je vypnutý (lib/features.ts); hook voláme vždy kvôli pravidlám Reactu
  const { count, openCart } = useCartStore();

  const links = [
    { href: `/${lang}/portfolio`, label: t.kolekcia },
    { href: `/${lang}/materialy`, label: t.wood },
    { href: `/${lang}/o-mne`, label: t.about },
    { href: `/${lang}/kontakt`, label: t.contact },
  ];
  const isActive = (href: string) => pathname.startsWith(href);

  // ── schovanie pri scrolle dole ────────────────────────────────
  // rAF: maximálne jedna kontrola na snímok (scroll event chodí častejšie)
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        // pod 80 px vždy viditeľná; inak podľa smeru (s toleranciou 6 px)
        if (y < 80) setHidden(false);
        else if (Math.abs(y - lastY) > 6) setHidden(y > lastY);
        lastY = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ── mobilné menu: zavrieť pri navigácii a klávesom Esc ───────
  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = false;
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && detailsRef.current?.open) {
        detailsRef.current.open = false;
        detailsRef.current.querySelector("summary")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-out-expo ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <nav
        aria-label={ui.mainNav}
        className="flex h-[var(--nav-h)] items-center justify-between gap-6 px-gutter text-fg"
      >
        <Link href={`/${lang}`} aria-label={ui.home} className="text-label font-medium tracking-[0.02em]">
          BELIWOOD
        </Link>

        {/* ── počítač ── */}
        <div className="hidden items-center gap-8 md:flex">
          <ul className="flex items-center gap-6 text-label">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`link-line ${isActive(l.href) ? "is-active" : "text-fg/75 hover:text-fg"} transition-colors`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <span aria-hidden className="h-4 w-px bg-line" />
          <LanguageSwitcher currentLang={lang} label={ui.language} />
          <ThemeToggle t={ui} />
          <MotionToggle t={ui} />
          {SALES_ENABLED && (
            <button type="button" onClick={openCart} className="text-label">
              {t.cartLabel} ({count()})
            </button>
          )}
        </div>

        {/* ── mobil: menu cez celú obrazovku ── */}
        <details ref={detailsRef} className="group md:hidden">
          <summary className="relative z-50 flex cursor-pointer list-none items-center gap-2 text-label [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">{ui.menu}</span>
            <span className="hidden group-open:inline">{ui.close}</span>
            <span aria-hidden className="relative block h-2 w-5">
              <span className="absolute inset-x-0 top-0 h-px bg-fg transition-transform duration-300 group-open:translate-y-1 group-open:rotate-45" />
              <span className="absolute inset-x-0 bottom-0 h-px bg-fg transition-transform duration-300 group-open:-translate-y-[3px] group-open:-rotate-45" />
            </span>
          </summary>
          <div className="fixed inset-0 z-40 flex flex-col justify-between bg-canvas px-gutter pt-[calc(var(--nav-h)+2rem)] pb-8">
            <ul className="flex flex-col gap-1">
              <li>
                <Link href={`/${lang}`} className="text-headline">
                  {t.home}
                </Link>
              </li>
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className={`text-headline ${isActive(l.href) ? "text-accent-text" : ""}`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-6">
              <LanguageSwitcher currentLang={lang} label={ui.language} />
              <ThemeToggle t={ui} />
              <MotionToggle t={ui} />
            </div>
          </div>
        </details>
      </nav>
    </header>
  );
}
