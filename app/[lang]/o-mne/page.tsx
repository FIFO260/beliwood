import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";
import { getHomepageSettings } from "@/lib/db";

// ============================================================
// /[lang]/o-mne — stránka „O mne" (predtým len sekcia #about na domove)
// ============================================================
// Texty berie z rovnakého miesta ako sekcia na domovskej stránke:
// najprv nastavenia z adminu (homepage_settings.about), inak slovník.
// Obsah je zatiaľ neutrálny zástupný text — pravdivý príbeh dodá Filip
// (SPEC §13). Rozloženie len preberá štruktúru stránky ochrany údajov;
// skutočný dizajn sa navrhne spolu s Filipom vo fáze 3.
// ============================================================

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [dict, settings] = await Promise.all([getDictionary(lang), getHomepageSettings()]);
  const about = {
    badge: settings.about?.badge || dict.home.aboutBadge,
    title: settings.about?.title || dict.home.aboutTitle,
    p1: settings.about?.p1 || dict.home.aboutP1,
    p2: settings.about?.p2 || dict.home.aboutP2,
  };

  return (
    <div className="min-h-screen bg-[#0D1321] px-6 pb-24 pt-32 text-[#FFEDDF]">
      <div className="mx-auto max-w-3xl">
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFEDDF]/40">
          {about.badge}
        </p>
        {/* whitespace-pre-line: nadpis v slovníku obsahuje \n (zalomenie riadku) */}
        <h1 className="mb-10 whitespace-pre-line font-display text-4xl font-bold leading-[1.15] md:text-5xl">
          {about.title}
        </h1>
        <p className="mb-6 text-base leading-relaxed text-[#FFEDDF]/70">{about.p1}</p>
        <p className="text-base leading-relaxed text-[#FFEDDF]/70">{about.p2}</p>
      </div>
    </div>
  );
}
