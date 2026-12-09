// ============================================================
// lib/homeData.ts — dáta pre domovskú stránku (len na serveri)
// ============================================================
// Domovská stránka potrebuje z databázy len málo: pár vybraných diel,
// ich roky pre ukážku časovej osi a zoznam druhov dreva. Tu sa to
// načíta, zoradí a prevedie na malé, bezpečné objekty pre klienta.
//
// PREČO samostatný súbor:
//  - stránka (app/[lang]/page.tsx) ostane krátka a čitateľná,
//  - do HTML (props klientskych komponentov) ide LEN to, čo je
//    potrebné — žiadne ceny, sklad ani interné stĺpce (SPEC §14).
//
// VÝPADOK DATABÁZY (SPEC §9): volania idú cez safe() (lib/safe.ts),
// takže domovská stránka pri výpadku DB nespadne na chybu 500, ale
// ukáže zástupné diela označené [čoskoro]. Prevod riadkov z DB na
// bezpečný tvar je spoločný pre všetky stránky (lib/works.ts).
// ============================================================

import { eq } from "drizzle-orm";
import { db } from "./db/index";
import { homepageSettingsTable, type HomeContent } from "./db/schema";
import { normalizeHomeContent } from "./admin/validate";
import { getSpecies, type Species } from "./species";
import { getWorks, pickI18n, placeholderWork, workWithPhoto, type Work } from "./works";
import { THEMES, type Theme } from "./motion";
import { authorName } from "./author";
import { cutoutBands } from "./cutoutShape";
import type { CutoutBands } from "./heroSplit";
import type { Locale } from "./i18n-config";
import {
  DEV_SAMPLES,
  SAMPLE_HEROES,
  SAMPLE_PORTRAIT,
  SAMPLE_TIMELINE,
  SAMPLE_WORKS,
} from "./devSamples";

/** Dielo pre domovskú stránku = spoločný tvar z lib/works.ts. */
export type HomeWork = Work;

/**
 * Jedna podoba hero pre jednu alebo viac tém (Filip 2026-12-08). Dielo
 * má ako hlavnú fotku tú, ktorá sa v týchto témach ukáže (aj s jej
 * výrezom). Témy s tou istou fotkou sa spoja do jednej podoby →
 * fotka je v HTML len raz.
 */
export interface HeroVariant {
  themes: Theme[];
  work: HomeWork;
  /** svetlá fotka s TMAVÝM textom (len téma Svetlá, Filip 2026-12-08):
   *  hero sa nestmaví a texty, sklo a hlavička sú atramentové */
  light: boolean;
  /** tvar výrezu (nepriehľadná plocha po pásoch) — HomeHero z neho na
   *  telefóne zistí, kde pero prechádza vo výške názvu (lib/heroSplit.ts);
   *  null = bez výrezu alebo sa tvar nepodarilo načítať */
  cutoutBands: CutoutBands | null;
}

export interface HomeData {
  /** podoby hero podľa témy (najmenej jedna; prvá patrí predvolenej
   *  Pôvodnej téme). Prepína ich CSS podľa <html data-theme>. */
  heroes: HeroVariant[];
  /** presne 5 diel pre scénu „Vybrané práce" (doplnené zástupnými) */
  works: HomeWork[];
  /** diela pre ukážku časovej osi, od najnovšieho roku */
  timeline: { year: number | null; works: HomeWork[] }[];
  /** druhy dreva (názov, kľúč, [charakter], fotky; v dev aj ukážky
   *  so `sample: true`) — scéna letokruhov (components/home/materials) */
  materials: Species[];
  /** portrét pre scénu „O mne": z admina LEN po potvrdení súhlasu
   *  (lib/author.ts); v dev ukážka; inak null */
  portrait: string | null;
  /** úvodný odsek z admina (null → text zo slovníka) */
  intro: string | null;
  /** 1. odsek „O mne" z admina (null → text zo slovníka) */
  aboutText: string | null;
}

const WORKS_COUNT = 5;


/**
 * @param placeholderName  slovo „Dielo / Piece / Stück / Praca"
 *                         zo slovníka pre zástupné diela
 */
/** Obsah domova z adminu; pri chybe (tabuľka / stĺpec ešte nie je) null. */
export async function readHomeContent(): Promise<HomeContent | null> {
  try {
    const [row] = await db.select({ c: homepageSettingsTable.content }).from(homepageSettingsTable).where(eq(homepageSettingsTable.id, 1));
    // staršie uložené nastavenia nemajú heroPhotos → doplní null
    return row?.c ? normalizeHomeContent(row.c) : null;
  } catch {
    return null;
  }
}

export async function getHomeData(
  lang: Locale,
  placeholderName: string,
  /** len vývoj: ?hero=pen = peň, ?hero=chair = kreslo (porovnanie) */
  heroVariant?: string,
  /** názvy druhov zo slovníka { slovenský: preložený } (záloha + dev) */
  knownSpecies: Record<string, string> = {},
): Promise<HomeData> {
  const [{ works: all, samples }, content, sp] = await Promise.all([
    getWorks(placeholderName, lang),
    readHomeContent(),
    getSpecies(lang, knownSpecies),
  ]);
  // ukážkové diela (dev, prázdna DB) berieme ako „žiadne skutočné diela"
  const real: HomeWork[] = samples ? [] : all;

  // „Vybrané práce" a hero podľa nastavení z adminu (Filip 2026-12-02):
  //  - vybrané diela v zvolenom poradí (zverejnené a existujúce),
  //  - zvyšok do 5 doplnia najnovšie diela, potom zástupné „Dielo N",
  //  - hero = zvolené dielo, inak prvé vybrané, inak najnovšie.
  const byId = new Map(real.map((w) => [w.id, w]));
  const chosen = (content?.selectedWorkIds ?? []).map((id) => byId.get(String(id))).filter((w): w is Work => !!w);
  const rest = real.filter((w) => !chosen.includes(w));
  const works = [...chosen, ...rest].slice(0, WORKS_COUNT);
  for (let n = works.length + 1; works.length < WORKS_COUNT; n++) {
    works.push(placeholderWork(`${placeholderName} ${n}`));
  }
  const heroPick = content?.heroWorkId ? byId.get(String(content.heroWorkId)) : undefined;
  // HERO (Filip 2026-12-02):
  //  - produkcia a preview: VŽDY skutočné dielo — zvolené v admine
  //    (heroWorkId), inak prvé zverejnené. Ukážka sa tam nedostane:
  //    DEV_SAMPLES je false (NODE_ENV !== "development") a súbory v
  //    public/dev-ukazky/ nie sú v gite.
  //  - `next dev` BEZ zvoleného diela: ukážková drevená misa s vyrezanou
  //    vrstvou a štítkom [ukážka] (zástupné dielo bez údajov; nižšie ju
  //    withSample doplní fotkou + výrezom). Keď Matej v adminu → Domov
  //    zvolí hero dielo, v dev sa ukáže to.
  const heroWork = DEV_SAMPLES && !heroPick ? placeholderWork(`${placeholderName} 1`) : (heroPick ?? works[0]);

  // Časová os: skupiny podľa roku (najviac 5 rokov, 2 diela na rok).
  // Diela bez roku idú do jednej skupiny „[bez roku]" / [čoskoro].
  const byYear = new Map<number | null, HomeWork[]>();
  for (const w of real.length ? real : works) {
    const list = byYear.get(w.year) ?? [];
    if (list.length < 2) list.push(w);
    byYear.set(w.year, list);
  }
  const timeline = [...byYear.entries()].slice(0, 5).map(([year, list]) => ({ year, works: list }));


  // ── Ukážkové fotky LEN v `next dev` (lib/devSamples.ts) ─────────
  // Dostanú ich len položky BEZ skutočnej fotky. V builde (preview aj
  // produkcia) je DEV_SAMPLES false → všetko ostáva ako vyššie.
  const withSample = (w: HomeWork, img: string): HomeWork =>
    !DEV_SAMPLES || w.img ? w : { ...w, img, sample: true };

  // Hero: v dev ukážka s vyrezaným predmetom (efekt hĺbky); variant
  // podľa adresy ?hero=bowl|chair|pen (predvolená misa).
  const variant = SAMPLE_HEROES[heroVariant ?? ""] ?? SAMPLE_HEROES.bowl;
  const heroBase = withSample(heroWork, variant.img);
  const hero: HomeWork = heroBase.sample ? { ...heroBase, cutout: variant.cutout } : heroBase;

  // ── HERO PODĽA TÉMY (Filip 2026-12-08) ──────────────────────────
  // V admine → Domov sa pre každú tému dá zvoliť fotka (heroPhotos).
  // Fotka určuje aj DIELO (karta v hero ukáže to dielo, ku ktorému
  // fotka patrí). Téma bez voľby, alebo s fotkou, ktorá už nie je
  // zverejnená (zmazaná, dielo v koncepte), ukáže `hero` vyššie —
  // správanie pred touto zmenou.
  const forTheme = (t: Theme): HomeWork => {
    const photoId = content?.heroPhotos[t];
    if (!photoId) return hero;
    for (const w of real) {
      const i = w.photoIds.indexOf(photoId);
      if (i >= 0) return workWithPhoto(w, i);
    }
    return hero;
  };
  // SVETLÝ HERO (tmavý text, bez stmavenia): len pre tému Svetlá a len
  // keď je v Domov ZVOLENÁ fotka — predpokladá sa, že je svetlá. Bez
  // voľby by Svetlá spadla na hlavnú fotku diela (tmavú) a tmavý text
  // na nej by sa nedal čítať.
  const isLight = (t: Theme) => t === "light" && !!content?.heroPhotos.light;
  // Spojiť témy s rovnakou fotkou a rovnakým vzhľadom (Tmavá + Svetlá bez
  // svetlého hera = pero na stole). Poradie podľa THEMES → prvá podoba je
  // vždy tá Pôvodnej témy.
  const heroes: HeroVariant[] = [];
  for (const t of THEMES) {
    const w = forTheme(t);
    const light = isLight(t);
    const same = heroes.find((h) => h.work.id === w.id && h.work.img === w.img && h.light === light);
    if (same) same.themes.push(t);
    else heroes.push({ themes: [t], work: w, light, cutoutBands: null });
  }
  // tvar výrezu každej podoby (server; pamätá sa podľa súboru) — na telefóne
  // sa názov rozdelí okolo pera (components/home/HomeHero.tsx)
  await Promise.all(
    heroes.map(async (h) => {
      h.cutoutBands = await cutoutBands(h.work.cutout);
    }),
  );
  const shownWorks = works.map((w, i) => withSample(w, SAMPLE_WORKS[i % SAMPLE_WORKS.length]));

  let shownTimeline = timeline;
  if (DEV_SAMPLES && real.length === 0) {
    // Bez skutočných diel: 3 skupiny po 2 ukážkach, aby bolo vidieť
    // striedanie strán a veľkostí. Rok ostáva prázdny ([čoskoro]) —
    // žiadne vymyslené roky.
    shownTimeline = [0, 1, 2].map((g) => ({
      year: null,
      works: [0, 1].map((k) => ({
        ...works[(g * 2 + k) % works.length],
        img: SAMPLE_TIMELINE[g * 2 + k],
        sample: true,
      })),
    }));
  } else if (DEV_SAMPLES) {
    let k = 0;
    shownTimeline = timeline.map((g) => ({
      ...g,
      works: g.works.map((w) => withSample(w, SAMPLE_TIMELINE[k++ % SAMPLE_TIMELINE.length])),
    }));
  }

  return {
    heroes,
    works: shownWorks,
    timeline: shownTimeline,
    materials: sp.list,
    // portrét z admina len po súhlase s menom; v dev ukážka (nie je to Matej)
    portrait: (authorName() ? content?.portraitUrl : null) ?? (DEV_SAMPLES ? SAMPLE_PORTRAIT : null),
    intro: pickI18n(content?.intro, lang),
    aboutText: pickI18n(content?.about.p1, lang),
  };
}
