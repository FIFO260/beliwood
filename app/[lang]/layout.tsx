// ============================================================
// app/[lang]/layout.tsx — KOREŇOVÝ LAYOUT verejného webu
// ============================================================
// PREČO je koreňový layout tu a nie v app/layout.tsx:
// Element <html> patrí do koreňového layoutu. Keď bol v app/layout.tsx,
// nemal prístup k jazyku z URL (parameter [lang] dostávajú len layouty
// a stránky POD priečinkom [lang]), takže mal natvrdo lang="sk" aj pre
// anglickú, nemeckú a poľskú verziu. Zlý jazyk v HTML škodí:
//  - čítačky obrazovky čítajú anglický text slovenskou výslovnosťou,
//  - Google horšie priraďuje stránku k jazyku,
//  - prehliadač ponúka zlý preklad / kontrolu pravopisu.
// Predtým to „opravoval" komponent LangSetter až v prehliadači po
// načítaní JavaScriptu — server (a vyhľadávače) videl stále "sk".
//
// Dôsledky tohto usporiadania (Next.js dokumentácia: „multiple root
// layouts"):
//  - /admin má vlastný koreňový layout (app/admin/layout.tsx),
//  - URL, ktorá nepatrí žiadnej route, obslúži app/global-not-found.tsx
//    (vyžaduje experimental.globalNotFound v next.config.ts).
// ============================================================

import type { Metadata } from "next";
import "../globals.css";
import { uncutSans, ephesis } from "@/lib/fonts";
import { getDictionary } from "@/lib/i18n";
import { locales } from "@/lib/i18n-config";
import { langOrNotFound } from "@/lib/lang";
import { SALES_ENABLED } from "@/lib/features";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartPanel from "@/components/Cart";
import SmoothScroll from "@/components/fx/SmoothScroll";
import MotionProvider from "@/components/fx/MotionProvider";
import DevLinkCheck from "@/components/DevLinkCheck";
import StatsBeacon from "@/components/StatsBeacon";
import DevMenuDebug from "@/components/DevMenuDebug";
import InlineScript from "@/components/InlineScript";
import { HEAD_SCRIPT } from "@/lib/motion";
import { SITE_URL } from "@/lib/seo";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

// Iné jazyky než tie z generateStaticParams (sk/en/de/pl) → 404 už pri
// smerovaní, ešte pred spustením tohto layoutu. PREČO: tento layout je
// koreňový (obsahuje <html>) — keby neznámy jazyk zistil až on cez
// notFound(), nemal by Next.js do čoho vykresliť 404 a vrátil by prázdnu
// stránku. Takto adresy ako /sitemap.xml alebo /foo.php (proxy.ts preskakuje
// cesty s bodkou) dostanú app/global-not-found.tsx.
// POZOR: nastavenie platí aj pre podstránky — dynamické [id] stránky preto
// majú vlastné `dynamicParams = true` (ich ID nie sú vopred známe).
export const dynamicParams = false;

// Spoločné metadáta (záloha). Každá stránka má od fázy 3 vlastný
// <title>, description, hreflang a Open Graph cez generateMetadata
// (lib/seo.ts). metadataBase = z neho sa skladajú úplné adresy.
// Bez slova „predaj" — web nič nepredáva ani neponúka; platí to aj pre
// text, ktorý vidí Google vo výsledkoch vyhľadávania (SPEC §14).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "BeliWood — Ručná práca z masívneho dreva",
  description: "BeliWood — ukážky ručnej práce z masívneho dreva: nábytok, drobné predmety a materiály.",
  // iOS Safari („data detectors") pred spustením Reactu prepisuje stránku:
  // čísla ako „14,5x2 cm" alebo roky berie ako telefón/dátum a obalí ich
  // odkazom, odkazom mailto: pridá atribúty x-apple-data-detectors… →
  // HTML v prehliadači sa líši od HTML zo servera a React hlási chybu
  // hydratácie (Filip 2026-12-08, skutočný iPhone). Vypnuté všetky druhy;
  // e-mail je na webe aj tak skutočný odkaz mailto:.
  formatDetection: { telephone: false, date: false, email: false, address: false },
  // Ikony: app/icon.png a app/apple-icon.png (konvencia Next.js, platí pre
  // celý web vrátane adminu) — logo v novej palete na nočnom pozadí,
  // generuje scripts/brand-logo.ts. Starý /logo.svg (limetková) sa nepoužíva.
};

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);

  return (
    // uncutSans.variable nastaví CSS premennú --font-uncut (lib/fonts.ts),
    // ktorú používa globals.css pre celé telo stránky.
    // suppressHydrationWarning: hlavičkový skript pridá na <html>
    // data-theme, data-motion a data-intro ešte pred Reactom; bez tohto by
    // React hlásil nezhodu medzi HTML zo servera a tým v prehliadači.
    // Platí LEN pre atribúty tohto jedného prvku (nie pre jeho deti).
    <html
      lang={lang}
      className={`h-full ${uncutSans.variable} ${ephesis.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Téma + profil pohybu PRED prvým vykreslením (lib/motion.ts).
            Bez JS sa nespustí → Pôvodná téma, žiadne animácie. InlineScript:
            spustí sa len z HTML servera, React v prehliadači ho nevykoná
            ani nehlási chybu „script tag" (components/InlineScript.tsx). */}
        <InlineScript html={HEAD_SCRIPT} />
      </head>
      {/* suppressHydrationWarning aj na <body>: rozšírenia prehliadača a
          iOS Safari môžu na <body> pridať atribúty (napr. štýl) skôr, než
          React prevezme stránku. Týka sa len atribútov <body>. */}
      <body suppressHydrationWarning className="min-h-full flex flex-col font-sans antialiased bg-canvas text-fg">
        {/* Preloader, vlastný kurzor a filmové zrno boli odstránené
            (DESIGN.md: zdržiavali obsah a „špinili" fotky). */}
        <MotionProvider>
          <Navbar t={dict.nav} ui={dict.ui} lang={lang} />
          {/* Košík sa vôbec nevykreslí, kým je predaj vypnutý (lib/features.ts).
              Nestačí ho skryť cez CSS — jeho texty by ostali v HTML a videli
              by ich vyhľadávače aj čítačky obrazovky. */}
          {SALES_ENABLED && <CartPanel t={dict.cart} lang={lang} />}
          <SmoothScroll>
            <main className="flex-1">{children}</main>
            <Footer t={dict.footer} lang={lang} />
          </SmoothScroll>
          {/* LEN vývoj: varovanie v konzole, ak by boli odkazy v tmavej téme čierne */}
          <StatsBeacon lang={lang} />
          {process.env.NODE_ENV === "development" && <DevLinkCheck />}
          {/* LEN vývoj: štítok vľavo dole so stavom mobilného menu (ladenie na iPhone) */}
          {process.env.NODE_ENV === "development" && <DevMenuDebug />}
        </MotionProvider>
      </body>
    </html>
  );
}
