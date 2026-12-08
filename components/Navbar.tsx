"use client";

// ============================================================
// components/Navbar.tsx — hlavná navigácia (štýl TERRA)
// ============================================================
// Podľa Filipovej spätnej väzby (2026-12-01, Pinterest „TERRA"):
//  - VĽAVO zaoblené „pilulky" s odkazmi (Portfólio, Materiály, O mne,
//    Kontakt); aktuálna stránka je plná,
//  - V STREDE logotyp BeliWood (Filip 2026-12-07, predtým text BELIWOOD),
//  - VPRAVO jazyk, téma a Pohyb (tiež pilulky).
//
// FARBA: na domovskej stránke leží navigácia priehľadne NAD fotkou
// (hero) → svetlý text (--on-photo) v oboch témach. Keď fotka odíde
// (alebo na iných stránkach), farby sa vrátia k téme a pilulky dostanú
// matné sklenené pozadie, aby boli čitateľné nad čímkoľvek. Okraje
// a ikonky idú cez currentColor → stačí zmeniť farbu textu hlavičky.
//
// Pri scrolle DOLE sa navigácia schová, pri scrolle HORE vráti.
// Mobil/tablet: logo + pilulka „Menu" → menu cez celú obrazovku na
// <details>/<summary> (funguje aj BEZ JavaScriptu).
// ============================================================

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useCartStore } from "@/store/cartStore";
import { SALES_ENABLED } from "@/lib/features";
import { getSmoother } from "@/components/fx/SmoothScroll";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { MotionToggle, ThemeToggle } from "@/components/nav/Toggles";
import Logotype from "@/components/ui/Logotype";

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
  themeOriginal: string;
  themeDark: string;
  themeLight: string;
  motion: string;
  motionOn: string;
  motionOff: string;
  language: string;
}

export default function Navbar({ t, ui, lang }: { t: NavT; ui: UiT; lang: string }) {
  const pathname = usePathname();
  const isHome = pathname === `/${lang}` || pathname === `/${lang}/`;
  // stránky, ktoré začínajú fotkou cez celú obrazovku: domov a detail
  // diela (/portfolio/12). Slúži len ako prvý odhad pred meraním.
  const photoPage = isHome || /\/portfolio\/[^/]+\/?$/.test(pathname);
  const [hidden, setHidden] = useState(false);
  // je navigácia práve nad fotkou v hero? (domov, detail diela)
  const [overPhoto, setOverPhoto] = useState(photoPage);
  // …a je to SVETLÝ hero (tmavý text v téme Svetlá, globals.css „Svetlý hero")?
  const [overLightHero, setOverLightHero] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  // je mobilné menu otvorené? (z atribútu `open` na <details>; menu funguje
  // aj bez JS, tento stav len pridáva zámok scrollu a ochranu hlavičky)
  const [menuOpen, setMenuOpen] = useState(false);
  // po hydratácii (len v prehliadači): panel menu sa vykreslí cez portál do
  // <body>. Server a prvé vykreslenie majú panel vo vnútri <details>
  // (záloha bez JS), potom ho nahradí portál — pozri „Panel menu" nižšie.
  // useSyncExternalStore: na serveri a pri hydratácii false, potom true
  // (bez setState v efekte)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // košík je vypnutý (lib/features.ts); hook voláme vždy kvôli pravidlám Reactu
  const { count, openCart } = useCartStore();

  const links = [
    { href: `/${lang}/portfolio`, label: t.kolekcia },
    { href: `/${lang}/materialy`, label: t.wood },
    { href: `/${lang}/o-mne`, label: t.about },
    { href: `/${lang}/kontakt`, label: t.contact },
  ];
  const isActive = (href: string) => pathname.startsWith(href);

  // ── scroll: schovanie pri scrolle dole + „sme ešte nad fotkou?" ──
  // rAF: maximálne jedna kontrola na snímok (scroll event chodí častejšie)
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      if (y < 80) setHidden(false);
      else if (Math.abs(y - lastY) > 6) setHidden(y > lastY);
      // navigácia je „nad fotkou", kým fotka (prvok s data-hero-photo)
      // ešte siaha pod jej spodný okraj. Meriame skutočnú polohu —
      // funguje aj s plynulým scrollom a s menšou fotkou na mobile.
      const hero = document.querySelector("[data-hero-photo]");
      // aj fotka, ktorá začína POD lištou (detail diela na výšku na počítači),
      // nie je „pod navigáciou" — svetlý text by tam na ploche stránky nebolo vidno
      const heroRect = hero?.getBoundingClientRect();
      const over = !!heroRect && heroRect.bottom > 90 && heroRect.top < 72;
      setOverPhoto(over);
      setOverLightHero(over && !!hero?.closest("[data-light-hero]"));
      lastY = y;
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    requestAnimationFrame(update);
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Stav menu sledujeme z atribútu `open` na <details> (MutationObserver) aj
  // z udalosti „toggle". Zámok scrollu a ochrana hlavičky závisia od tohto
  // stavu, preto sa naň nespoliehame len na jednu udalosť (na iOS Safari
  // sa nesmie stratiť).
  useEffect(() => {
    const d = detailsRef.current;
    if (!d) return;
    const sync = () => setMenuOpen(d.open);
    const mo = new MutationObserver(sync);
    mo.observe(d, { attributes: true, attributeFilter: ["open"] });
    d.addEventListener("toggle", sync);
    return () => {
      mo.disconnect();
      d.removeEventListener("toggle", sync);
    };
  }, []);

  // ── mobilné menu: zavrieť pri navigácii, klávese Esc, kliknutí na odkaz,
  //    návrate späť a zväčšení okna ────────────────────────────────────
  const closeMenu = () => {
    if (detailsRef.current) detailsRef.current.open = false;
  };
  useEffect(() => {
    closeMenu();
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && detailsRef.current?.open) {
        detailsRef.current.open = false;
        detailsRef.current.querySelector("summary")?.focus();
      }
    };
    // Späť (popstate) a návrat zo „zálohy stránok" prehliadača (pageshow
    // s persisted — iPhone Safari vráti stránku aj s otvoreným menu a
    // zamknutým scrollom) menu zavrú.
    const onBack = () => closeMenu();
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) closeMenu();
    };
    // od 1024 px sa menu nezobrazuje → otvorené by držalo zámok scrollu
    // neviditeľne (otočenie telefónu, zmena okna)
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && closeMenu();
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onBack);
    window.addEventListener("pageshow", onShow);
    // odchod zo stránky (aj do „zálohy stránok" — bfcache): menu zavrieť HNEĎ,
    // aby sa zámok scrollu uvoľnil ešte pred uložením stránky, nielen po návrate
    window.addEventListener("pagehide", onBack);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("pagehide", onBack);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // ── ZÁMOK SCROLLU stránky, kým je menu otvorené (Filip 2026-12-08:
  //    na iPhone Safari bola stránka za menu vidno a dala sa posúvať) ──
  // iOS Safari ignoruje samotné `overflow: hidden` na <body> (staršie
  // verzie) → <body> sa PRIPEVNÍ (position: fixed) s posunom top = −scrollY,
  // takže stránka vizuálne ostane na mieste; po zatvorení sa polohy vrátia
  // a scroll sa obnoví presne na pôvodné miesto (bez skoku). Pri plynulom
  // scrolle (ScrollSmoother, úzke okno s myšou) sa body neprichytáva —
  // smoother si drží vlastnú výšku — ale sa pozastaví.
  useEffect(() => {
    if (!menuOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const smoother = getSmoother();
    const y = window.scrollY;
    // Meníme len tieto vlastnosti a pri zatvorení vrátime PRESNE ich
    // pôvodné hodnoty (nie celý atribút style — ScrollSmoother si na <body>
    // drží vlastnú výšku a tú nesmieme prepísať starou kópiou).
    const set = (el: HTMLElement, props: Record<string, string>) => {
      const prev: Record<string, string> = {};
      for (const [k, v] of Object.entries(props)) {
        prev[k] = el.style.getPropertyValue(k);
        el.style.setProperty(k, v);
      }
      return () => {
        for (const [k, v] of Object.entries(prev)) {
          if (v) el.style.setProperty(k, v);
          else el.style.removeProperty(k);
        }
      };
    };
    const restoreHtml = set(html, {
      overflow: "hidden",
      // bez „gumového" dobehu okna (iOS Safari 16+): pri ťahaní mimo panelu
      // by sa inak hýbala celá stránka a pôsobilo to, že sa posúva
      "overscroll-behavior": "none",
    });
    const restoreBody = set(
      body,
      smoother
        ? { "overscroll-behavior": "none" }
        : { "overscroll-behavior": "none", position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" },
    );
    if (smoother) smoother.paused(true);
    // ZÁMOK DOTYKOV (Filip 2026-12-08, skutočný iPhone): samotné pripnutie
    // <body> iOS Safari nemusí stačiť. Každý pohyb prsta (touchmove) mimo
    // posúvateľného panelu sa zruší; vo vnútri panelu sa povolí, len kým sa
    // panel naozaj môže posunúť tým smerom — na jeho hornom/dolnom okraji
    // by sa ťah inak „prelial" na stránku (scroll chaining).
    // { passive: false } je nutné, inak prehliadač preventDefault ignoruje.
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) return; // priblíženie dvoma prstami nechať
      const panel = document.getElementById("mobile-menu");
      const target = e.target as Node | null;
      if (!panel || !target || !panel.contains(target)) {
        e.preventDefault();
        return;
      }
      const dy = (e.touches[0]?.clientY ?? 0) - startY; // > 0 = ťah nadol (scroll hore)
      const atTop = panel.scrollTop <= 0;
      const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;
      const cannotScroll = panel.scrollHeight <= panel.clientHeight;
      if (cannotScroll || (dy > 0 && atTop) || (dy < 0 && atBottom)) e.preventDefault();
    };
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    (window as Window & { __menuTouchLock?: boolean }).__menuTouchLock = true;

    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove", onTouchMove);
      (window as Window & { __menuTouchLock?: boolean }).__menuTouchLock = false;
      restoreHtml();
      restoreBody();
      if (smoother) {
        smoother.paused(false);
      } else {
        window.scrollTo({ top: y, behavior: "instant" });
      }
    };
  }, [menuOpen]);

  // Pilulka = matné sklo, aby bola čitateľná nad AKOUKOĽVEK fotkou:
  //  - nad fotkou: tmavé priesvitné sklo + svetlý text (--on-photo);
  //    svetlá fotka by inak „zjedla" svetlé písmo (Filip 2026-12-01)
  //  - inde: sklo z farby pozadia témy
  // Otvorené menu: hlavička (logo + „Zavrieť") leží na nepriehľadnom paneli
  // v farbe témy, nie na fotke → bežný (nie „nad fotkou") vzhľad.
  const lookOver = overPhoto && !menuOpen;
  const glass = lookOver ? "bg-glass-nav backdrop-blur-md" : "bg-canvas/70 backdrop-blur-md";
  const pill = `rounded-full border px-4 py-2 text-label transition-surface ${glass}`;
  const pillIdle = lookOver
    ? "border-on-photo/25 hover:border-on-photo/60"
    : "border-current/30 hover:border-current/70";
  // aktuálna stránka = plná pilulka (nad fotkou svetlá s tmavým textom)
  const pillActive = lookOver ? "border-on-photo bg-on-photo text-on-photo-inv" : "border-fg bg-fg text-canvas";

  // Panel menu — jedna definícia pre zálohu v <details> aj pre portál.
  // NEPRIEHĽADNÝ: `bg-canvas` aj inline `var(--bg)` (poistka, keby trieda
  // nebola v zostavenom CSS); `fixed inset-0` cez celé okno, `h-dvh` pre
  // zbaľovanie lišty Safari; z-index 55 nad celou stránkou, ale pod
  // hlavičkou (z-60 pri otvorenom menu), aby ostalo vidno logo a „Zavrieť".
  // overflow-y-auto + overscroll-contain: na nízkom okne sa posúva len
  // panel, nie stránka za ním. Klik na odkaz (aj na tú istú stránku) menu
  // zavrie. Obsah je v poradí čítania hneď za tlačidlom Menu.
  const menuPanel = (
    <div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label={ui.menu}
      style={{ background: "var(--bg)", color: "var(--fg)" }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) closeMenu();
      }}
      className="fixed inset-0 z-[55] flex h-dvh [transform:translateZ(0)] touch-pan-y flex-col justify-between gap-8 overflow-y-auto overscroll-contain bg-canvas px-5 pt-[calc(var(--nav-h)+2rem)] pb-8 text-fg md:px-8 lg:hidden"
    >
      <ul className="flex flex-col items-start gap-3">
        <li>
          <Link href={`/${lang}`} className="inline-block rounded-full border border-line px-6 py-3 text-headline">
            {t.home}
          </Link>
        </li>
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`inline-block rounded-full border px-6 py-3 text-headline ${
                isActive(l.href) ? "border-fg bg-fg text-canvas" : "border-line"
              }`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <LanguageSwitcher currentLang={lang} label={ui.language} />
        <ThemeToggle t={ui} full />
        <MotionToggle t={ui} />
      </div>
    </div>
  );

  // translate-none, NIE translate-y-0 (oprava 2026-12-08): akákoľvek
  // hodnota CSS `translate` (aj 0) robí z hlavičky „containing block" pre
  // position: fixed → mobilné menu (fixed inset-0) bolo vysoké len ako
  // hlavička a pod ním presvitala stránka. `none` túto vlastnosť nemá.
  return (
    <header
      data-over-light-hero={overLightHero ? "" : undefined}
      className={`fixed inset-x-0 top-0 transition-transform duration-500 ease-out-expo ${
        // otvorené menu: hlavička (logo + „Zavrieť") nad panelom v <body>
        menuOpen ? "z-[60]" : "z-40"
      } ${
        // otvorené menu hlavičku NIKDY neschová: menu je jej potomok, odsunutá
        // hlavička by so sebou odniesla aj menu a odkryla stránku
        hidden && !menuOpen ? "-translate-y-full" : "translate-none"
      } ${lookOver ? "text-on-photo" : "text-fg"}`}
    >
      <nav
        aria-label={ui.mainNav}
        className="relative flex h-[var(--nav-h)] items-center justify-between gap-4 px-5 md:px-8"
      >
        {/* ── vľavo: pilulky s odkazmi (počítač) ── */}
        <ul className="hidden items-center gap-2 lg:flex">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`${pill} inline-block ${active ? pillActive : pillIdle}`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* ── stred: logo ── */}
        {/* logotyp v sklenenej pilulke (aj na mobile) — čitateľný nad fotkou.
            Pilulka má PEVNE výšku ostatných pilulek (riadok text-label 1,3em
            + 2 × 0,5rem); logotyp v nej je o niečo vyšší ako písmo (1,5em),
            lebo má tenké ťahy a pri výške písma by pôsobil bledo.
            „Beli" berie farbu textu hlavičky (currentColor). */}
        <Link
          href={`/${lang}`}
          aria-label={ui.home}
          className={`flex h-[calc(1.3em+1rem)] items-center rounded-full px-4 text-label lg:absolute lg:left-1/2 lg:-translate-x-1/2 ${glass}`}
        >
          <Logotype className="block h-[1.5em] w-auto" />
        </Link>

        {/* ── vpravo: jazyk, téma, pohyb (počítač) ── */}
        <div className="hidden items-center gap-2 lg:flex">
          <div className={`rounded-full ${glass}`}>
            <LanguageSwitcher currentLang={lang} label={ui.language} />
          </div>
          <ThemeToggle t={ui} className={glass} />
          <MotionToggle t={ui} className={glass} />
          {SALES_ENABLED && (
            <button type="button" onClick={openCart} className={`${pill} ${pillIdle}`}>
              {t.cartLabel} ({count()})
            </button>
          )}
        </div>

        {/* ── mobil / tablet: pilulka „Menu" → menu cez celú obrazovku ── */}
        <details ref={detailsRef} className="group lg:hidden">
          <summary
            className={`relative z-50 flex cursor-pointer list-none items-center gap-2 ${pill} ${pillIdle} group-open:text-fg [&::-webkit-details-marker]:hidden`}
          >
            <span className="group-open:hidden">{ui.menu}</span>
            <span className="hidden group-open:inline">{ui.close}</span>
            <span aria-hidden className="relative block h-2 w-4">
              <span className="absolute inset-x-0 top-0 h-px bg-current transition-transform duration-300 group-open:translate-y-1 group-open:rotate-45" />
              <span className="absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-300 group-open:-translate-y-[3px] group-open:-rotate-45" />
            </span>
          </summary>
          {/* PANEL MENU. Bez JS (a pri prvom vykreslení) je to potomok <details>:
              otvorí sa natívne a je nepriehľadný, cez celú obrazovku. S JS ho
              nahradí portál do <body> (nižšie). PREČO portál (Filip 2026-12-08,
              skutočný iPhone): panel vo vnútri hlavičky — prvku s `translate`,
              `transition` a fixnou polohou — nebol na iOS Safari nepriehľadný
              a stránka presvitala; Playwright WebKit to nezreprodukoval. Panel
              priamo v <body> nemá žiadneho transformovaného predka, takže
              `position: fixed` sa vzťahuje na okno a nič ho neorezáva. */}
          {!mounted && menuPanel}
        </details>
        {mounted && menuOpen && createPortal(menuPanel, document.body)}
      </nav>
    </header>
  );
}
