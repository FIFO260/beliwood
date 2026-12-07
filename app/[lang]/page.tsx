// ============================================================
// app/[lang]/page.tsx — DOMOVSKÁ STRÁNKA (prototyp redizajnu)
// ============================================================
// Sedem scén podľa Filipovho konceptu (docs/ref/koncept-redizajn.md):
//   1. Hero „BELI / WOOD"        — components/home/HomeHero
//   2. Úvodný odsek              — HomeIntro
//   3. Pás druhov dreva          — SpeciesMarquee
//   4. Vybrané práce 01 / 05     — SelectedWorks
//   5. Ukážka časovej osi        — TimelineTeaser
//   6. „Ahoj, som …" / „Ahoj, vitaj." — HomeAbout (meno len so súhlasom, lib/author.ts)
//   7. „Napíš mi."               — HomeContact
//
// Server komponent: dáta sa načítajú na serveri (lib/homeData.ts),
// celý obsah je v HTML aj bez JavaScriptu. Klientske komponenty
// dostávajú len malé objekty — žiadne ceny ani sklad (SPEC §14).
//
// ============================================================

import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata, jsonLd, SITE_URL, SITE_NAME } from "@/lib/seo";
import { getHomeData } from "@/lib/homeData";
import HomeHero from "@/components/home/HomeHero";
import HomeIntro from "@/components/home/HomeIntro";
import SpeciesMarquee from "@/components/home/SpeciesMarquee";
import MaterialScene, { type MaterialVariant } from "@/components/home/materials/MaterialScene";
import { materialSceneItems } from "@/components/home/materials/items";
import SelectedWorks from "@/components/home/SelectedWorks";
import TimelineTeaser from "@/components/home/TimelineTeaser";
import HomeAbout from "@/components/home/HomeAbout";
import HomeContact from "@/components/home/HomeContact";
import { DEV_SAMPLES } from "@/lib/devSamples";
import { authorName } from "@/lib/author";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "", title: m.home.title, description: m.home.description, fullTitle: true });
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);
  // ?hero=pen (len vývoj) = náhradná ukážková fotka v hero. searchParams
  // čítame LEN v dev: v produkcii by čítanie spravilo stránku dynamickou.
  const query = DEV_SAMPLES ? await searchParams : {};
  const heroVariant = query.hero;
  // PROTOTYP scény materiálov (Filip 2026-12-07) — LEN v dev:
  //   ?species=a|b|c  variant náhrady pásu druhov (inak pôvodný pás)
  //   ?count=3        k skutočným druhom pridá ukážky [ukážka] (rast)
  const materialVariant = (["a", "b", "c"] as const).find((v) => v === query.species) as MaterialVariant | undefined;
  const materialCount = query.count === "3" ? 3 : 0;
  const { hero, works, timeline, species, materials, portrait, intro, aboutText } = await getHomeData(
    lang,
    dict.scenes.worksPiece,
    typeof heroVariant === "string" ? heroVariant : undefined,
    dict.labels.species,
  );
  // SÚHLAS S MENOM (lib/author.ts, Filip 2026-12-02): kým Matej
  // nepotvrdí súhlas, domov pozdraví neutrálne („Ahoj, vitaj.") a meno
  // nesmie byť ani v HTML. Texty scén idú ako props do viacerých
  // klientskych komponentov (Next.js ich zapíše do stránky), preto
  // prepíšeme všetky tri texty s menom priamo v tomto objekte.
  const named = authorName() !== null;
  const s = named
    ? dict.scenes
    : {
        ...dict.scenes,
        aboutHello2: dict.about.helloNeutral,
        aboutPhotoAlt: dict.about.photoAltNeutral,
        aboutPhotoSampleAlt: dict.about.photoSampleAltNeutral,
      };
  // Druhy dreva v pási: názvy už v jazyku stránky (lib/species.ts; v dev
  // pri malej DB doplnené zo slovníka, aby bolo vidieť, ako pás pôsobí).
  const speciesNames = species;
  const soon = dict.ui.soon;
  // Kategória v karte hero: preložená skupina diela ([Doplnky]), nie surová hodnota
  const heroWork = hero.id !== null ? { ...hero, category: dict.portfolio[hero.group] } : hero;

  // Štruktúrované dáta: len WebSite. ŽIADNE „Person" ani meno autora,
  // kým nie je potvrdený súhlas (lib/author.ts, Filip 2026-12-01).
  const ld = { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/${lang}`, inLanguage: lang };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <HomeHero t={s} work={heroWork} soonLabel={soon} nextId="uvod" lang={lang} />
      <HomeIntro id="uvod" text={intro ?? s.intro} />
      {materialVariant ? (
        <MaterialScene
          variant={materialVariant}
          items={await materialSceneItems(materials, lang, dict.materials.species, materialCount)}
          labels={{ section: s.materialsLabel, sample: s.sample, overviewHref: `/${lang}/materialy` }}
        />
      ) : (
        <SpeciesMarquee species={speciesNames} href={`/${lang}/materialy`} label={s.speciesLabel} />
      )}
      <SelectedWorks works={works} lang={lang} t={s} soonLabel={soon} />
      <TimelineTeaser groups={timeline} lang={lang} t={s} soonLabel={soon} />
      <HomeAbout t={s} text={aboutText ?? dict.home.aboutP1} lang={lang} soonLabel={soon} portrait={portrait} />
      <HomeContact t={s} id="kontakt" />
    </>
  );
}
