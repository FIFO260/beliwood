// ============================================================
// app/[lang]/o-mne/page.tsx — O MNE (fáza 3)
// ============================================================
// Filip 2026-12-01: scéna z domovskej stránky („Ahoj, …" obrím písmom
// cez portrét) + dlhší text + „Ako pracujem" v 3 krátkych blokoch.
//
// SÚHLAS S MENOM (lib/author.ts): kým Filip nepotvrdí Matejov súhlas,
// táto stránka meno NEUKAZUJE — pozdrav je neutrálny („Ahoj, vitaj.")
// a alt portrétu tiež. Prepnutie = jeden riadok AUTHOR_NAME_CONFIRMED.
//
// TEXTY sú zatiaľ ZÁSTUPNÉ a neutrálne (žiadne tvrdenia o postupe,
// skúsenostiach, rokoch ani kvalite) — zoznam kľúčov je v
// docs/plans/faza-3.md, skutočné texty dodá Filip / Matej.
// Poradie zdrojov dlhého textu: admin (homepage_settings.about) → slovník.
// ============================================================

import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata } from "@/lib/seo";
import { readHomeContent } from "@/lib/homeData";
import { pickI18n } from "@/lib/works";
import { authorName } from "@/lib/author";
import { DEV_SAMPLES, SAMPLE_PORTRAIT } from "@/lib/devSamples";
import HomeAbout from "@/components/home/HomeAbout";
import RevealGroup from "@/components/fx/RevealGroup";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "/o-mne", title: m.about.title, description: m.about.description });
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts)
  const lang = langOrNotFound(rawLang);
  // readHomeContent má vlastnú zálohu (pri výpadku DB / chýbajúcej tabuľke null)
  const [dict, content] = await Promise.all([getDictionary(lang), readHomeContent()]);
  const t = dict.about;
  const named = authorName() !== null;

  // texty z admina (SK + voliteľné jazyky), inak zástupné zo slovníka
  const text1 = pickI18n(content?.about.p1, lang) || t.pageText1;
  const text2 = pickI18n(content?.about.p2, lang) || t.pageText2;
  const how = [
    [t.how1Title, t.how1Text],
    [t.how2Title, t.how2Text],
    [t.how3Title, t.how3Text],
  ] as const;

  return (
    <HomeAbout
      variant="page"
      // Bez súhlasu sa meno nesmie dostať ani do HTML: texty idú ako
      // props klientskeho komponentu a Next.js ich zapíše do stránky.
      // Preto prepíšeme VŠETKY tri texty s menom (pozdrav, alt, ukážka).
      t={
        named
          ? dict.scenes
          : {
              ...dict.scenes,
              aboutHello2: t.helloNeutral,
              aboutPhotoAlt: t.photoAltNeutral,
              aboutPhotoSampleAlt: t.photoSampleAltNeutral,
            }
      }
      text={text1}
      lang={lang}
      soonLabel={dict.ui.soon}
      // portrét z admina len po súhlase s menom (lib/author.ts); v dev ukážka
      portrait={(named ? content?.portraitUrl : null) ?? (DEV_SAMPLES ? SAMPLE_PORTRAIT : null)}
    >
      <div className="mt-8 grid md:grid-cols-12">
        <p className="max-w-[46ch] text-body md:col-span-5 md:col-start-6">{text2}</p>
      </div>

      {/* „Ako pracujem" — 3 krátke bloky [01] [02] [03] */}
      <section aria-labelledby="how-title" className="mt-section">
        <h2 id="how-title" className="text-headline font-medium">
          {t.howTitle}
        </h2>
        <RevealGroup className="mt-10 grid gap-10 border-t border-line pt-8 md:mt-14 md:grid-cols-3 md:gap-gutter">
          {how.map(([title, body], i) => (
            <div key={title} data-reveal-item>
              <p className="text-label text-muted tabular-nums">[{String(i + 1).padStart(2, "0")}]</p>
              <h3 className="mt-4 text-lead font-medium">{title}</h3>
              <p className="mt-3 max-w-[40ch] text-body text-muted">{body}</p>
            </div>
          ))}
        </RevealGroup>
      </section>
    </HomeAbout>
  );
}
