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
// VÝPADOK DATABÁZY: getPortfolioItems / getWoodProducts zatiaľ nemajú
// vlastnú zálohu (SPEC §9, rieši fáza 4). Tu ich obalíme try/catch,
// aby domovská stránka pri výpadku DB nespadla na chybu 500, ale
// ukázala zástupné diela označené [čoskoro].
// ============================================================

import { getPortfolioItems, getWoodProducts } from "./db";
import { isPlaceholder } from "./placeholder";
import {
  DEV_SAMPLES,
  SAMPLE_HERO,
  SAMPLE_HERO_ALT,
  SAMPLE_HERO_CUTOUT,
  SAMPLE_PORTRAIT,
  SAMPLE_TIMELINE,
  SAMPLE_WORKS,
} from "./devSamples";

/** Dielo tak, ako ho potrebuje domovská stránka. */
export interface HomeWork {
  /** null = zástupné dielo (ešte nie je v databáze) */
  id: number | null;
  name: string;
  /** null = fotka chýba → zobrazí sa plocha [čoskoro] */
  img: string | null;
  wood: string | null;
  year: number | null;
  /** vlastná farba diela (fáza 4: vypočíta sa z fotky); zatiaľ null */
  tone: string | null;
  category: string | null;
  /** rozmery (napr. „120 × 60 cm") — DB ich zatiaľ nemá (fáza 4) */
  dimensions: string | null;
  /**
   * Vyrezaný predmet z fotky (PNG s priehľadným pozadím) pre efekt
   * hĺbky v hero: predmet prekryje obrie písmená. MUSÍ mať rovnaké
   * rozmery ako fotka (inak nesedí). Pole v admine príde vo fáze 4.
   */
  cutout: string | null;
  /** body na fotke (x, y v %, popis); z adminu vo fáze 4 */
  hotspots: { x: number; y: number; label: string }[] | null;
  /** true = ukážková fotka len na vývoj (lib/devSamples.ts) → štítok [ukážka] */
  sample: boolean;
}

export interface HomeData {
  /** dielo pre hero (prvé vybrané; v dev s vlastnou ukážkovou fotkou) */
  hero: HomeWork;
  /** presne 5 diel pre scénu „Vybrané práce" (doplnené zástupnými) */
  works: HomeWork[];
  /** diela pre ukážku časovej osi, od najnovšieho roku */
  timeline: { year: number | null; works: HomeWork[] }[];
  /** druhy dreva pre pás (marquee) */
  species: string[];
  /** portrét pre scénu „O mne" (zatiaľ len ukážka v dev, inak null) */
  portrait: string | null;
}

const WORKS_COUNT = 5;

// Ak v DB nie sú žiadne druhy dreva, použije sa zoznam z Filipovho
// konceptu (docs/ref/koncept-redizajn.md, scéna 3).
const FALLBACK_SPECIES = ["Dub", "Orech", "Buk", "Čerešňa"];

async function safe<T>(fn: () => Promise<T>, fallback: T, label: string): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error(`${label} zlyhala, používam zástupné dáta:`, e);
    return fallback;
  }
}

/**
 * @param placeholderName  slovo „Dielo / Piece / Stück / Praca"
 *                         zo slovníka pre zástupné diela
 */
export async function getHomeData(
  placeholderName: string,
  /** len vývoj: "pen" = náhradná fotka pre hero (adresa ?hero=pen) */
  heroVariant?: string,
): Promise<HomeData> {
  const [items, woods] = await Promise.all([
    safe(getPortfolioItems, [], "getPortfolioItems"),
    safe(getWoodProducts, [], "getWoodProducts"),
  ]);

  // Prevod na bezpečný tvar + odfiltrovanie zástupného SVG zo starých dát
  const real: HomeWork[] = items.map((it) => ({
    id: it.id,
    name: it.name,
    img: isPlaceholder(it.img) ? null : it.img,
    wood: it.woodSpecies || null,
    year: it.year || null,
    tone: null,
    category: it.category || null,
    dimensions: null,
    cutout: null,
    hotspots: null,
    sample: false,
  }));

  // Poradie: najprv „featured" (Filip ich označí v admine), potom
  // najnovšie podľa roku. Stabilné triedenie zachová poradie z DB.
  const featuredIds = new Set(items.filter((it) => it.featured).map((it) => it.id));
  const ordered = [...real].sort(
    (a, b) =>
      Number(featuredIds.has(b.id!)) - Number(featuredIds.has(a.id!)) ||
      (b.year ?? 0) - (a.year ?? 0),
  );

  // Doplnenie do 5 zástupnými dielami — bez vymyslených údajov:
  // názov „Dielo 3", žiadne drevo, žiadny rok, fotka [čoskoro].
  const works = ordered.slice(0, WORKS_COUNT);
  for (let n = works.length + 1; works.length < WORKS_COUNT; n++) {
    works.push({
      id: null,
      name: `${placeholderName} ${n}`,
      img: null,
      wood: null,
      year: null,
      tone: null,
      category: null,
      dimensions: null,
      cutout: null,
      hotspots: null,
      sample: false,
    });
  }

  // Časová os: skupiny podľa roku (najviac 5 rokov, 2 diela na rok).
  // Diela bez roku (zástupné) idú do jednej skupiny „[čoskoro]".
  const byYear = new Map<number | null, HomeWork[]>();
  for (const w of real.length ? [...real].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)) : works) {
    const key = w.year;
    const list = byYear.get(key) ?? [];
    if (list.length < 2) list.push(w);
    byYear.set(key, list);
  }
  const timeline = [...byYear.entries()]
    .slice(0, 5)
    .map(([year, list]) => ({ year, works: list }));

  // Druhy dreva: unikátne, v poradí z DB
  const species = [...new Set(woods.map((w) => String(w.species).trim()).filter(Boolean))];

  // ── Ukážkové fotky LEN v `next dev` (lib/devSamples.ts) ─────────
  // Dostanú ich len položky BEZ skutočnej fotky. V builde (preview aj
  // produkcia) je DEV_SAMPLES false → všetko ostáva ako vyššie.
  const withSample = (w: HomeWork, img: string): HomeWork =>
    !DEV_SAMPLES || w.img ? w : { ...w, img, sample: true };

  // Hero: v dev kreslo s vyrezaným predmetom (efekt hĺbky); ?hero=pen
  // ukáže náhradnú fotku peňa (bez výrezu).
  const alt = heroVariant === "pen";
  const heroBase = withSample(works[0], alt ? SAMPLE_HERO_ALT : SAMPLE_HERO);
  const hero: HomeWork =
    heroBase.sample && !alt ? { ...heroBase, cutout: SAMPLE_HERO_CUTOUT } : heroBase;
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
    hero,
    works: shownWorks,
    timeline: shownTimeline,
    species: species.length ? species : FALLBACK_SPECIES,
    portrait: DEV_SAMPLES ? SAMPLE_PORTRAIT : null,
  };
}
