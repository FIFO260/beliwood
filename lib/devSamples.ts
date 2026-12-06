// ============================================================
// lib/devSamples.ts — UKÁŽKOVÉ FOTKY len na vývoj (next dev)
// ============================================================
// Výnimka z CLAUDE.md (Filip, 2026-12-01): na posúdenie dizajnu smú
// byť v `next dev` kvalitné fotky s voľnou licenciou namiesto plochých
// zástupných plôch [čoskoro]. Zdroje, autori a licencie sú v
// docs/ref/ukazky-zdroje.md.
//
// TRI POISTKY, aby sa nikdy nedostali na web:
//  1. DEV_SAMPLES platí len pri NODE_ENV === "development" (next dev).
//     `next build` (preview aj produkcia na Verceli) nastaví
//     "production" → funkcie nižšie nerobia nič.
//  2. Súbory sú v public/dev-ukazky/, ktorý je v .gitignore → na Vercel
//     sa ani nenahrajú.
//  3. Nahrádzajú sa LEN položky BEZ skutočnej fotky. Keď Filip nahrá
//     vlastnú fotku, má prednosť vždy ona.
// Na webe majú štítok [ukážka] (components/ui/Photo), aby si ich nikto
// nepomýlil s prácou Mateja (autora diel).
// ============================================================

export const DEV_SAMPLES = process.env.NODE_ENV === "development";

const DIR = "/dev-ukazky";

/**
 * Ukážky pre hero. Každá má fotku a voliteľne VYREZANÝ PREDMET (PNG
 * s priehľadným pozadím v ROVNAKOM rozmere 2560×1440 a na rovnakom
 * mieste) — vrstva nad obrím BELIWOOD = efekt hĺbky (JAPAN/TERRA).
 *  - "bowl"  (predvolená): orechová misa na tmavom pozadí. Predmet
 *            vyrezaný (Apple Vision), položený na takmer čierne pozadie
 *            s mäkkým teplým svetlom a tieňom (ukazky-tools/compose.swift).
 *            Horný okraj misy prekryje spodok písmen.
 *  - "chair" (?hero=chair): hojdacie kreslo v tmavom podkroví + výrez.
 *  - "pen"   (?hero=pen): tmavý peň s letokruhmi, bez výrezu.
 */
export const SAMPLE_HEROES: Record<string, { img: string; cutout: string | null }> = {
  // -v2: menšia a nižšie (len okraj prekrýva spodok písmen); nový názov
  // súboru, aby optimalizátor obrázkov nepoužil starú verziu z cache
  bowl: { img: `${DIR}/hero-misa-v2.jpg`, cutout: `${DIR}/hero-misa-v2-vyrez.png` },
  chair: { img: `${DIR}/hero-stolicka.jpg`, cutout: `${DIR}/hero-stolicka-vyrez.png` },
  pen: { img: `${DIR}/hero-pen.jpg`, cutout: null },
};

/** Portrét pre scénu „Ahoj, som Matej." — náhodný človek ZOZADU (nedá
 *  sa identifikovať a nik ho nepovažuje za Mateja), štítok [ukážka]. */
export const SAMPLE_PORTRAIT = `${DIR}/o-mne-portret.jpg`;

/** 5 fotiek pre „Vybrané práce" — detaily a textúry, nie hotový nábytok
 *  (aby si ich nikto nepomýlil s Matejovou prácou) */
export const SAMPLE_WORKS = [
  `${DIR}/dielo-1-hoblik.jpg`,
  `${DIR}/dielo-2-dielna.jpg`,
  `${DIR}/dielo-3-celo.jpg`,
  `${DIR}/dielo-4-hrca.png`,
  `${DIR}/dielo-5-dosky.jpg`,
];

/** 6 fotiek pre ukážku časovej osi */
export const SAMPLE_TIMELINE = [
  `${DIR}/os-1-cela.jpg`,
  `${DIR}/os-2-dielna.jpg`,
  `${DIR}/os-3-dosky.jpg`,
  `${DIR}/os-4-rez.jpg`,
  `${DIR}/os-5-polena.jpg`,
  `${DIR}/os-6-drevo.jpg`,
];

/**
 * Vzorky dreva podľa druhu (názov druhu z DB, malými písmenami).
 * Len presná zhoda — iný druh pod cudzím menom by klamal aj ako ukážka.
 * Suar: voľne licencovaná fotka sa nenašla → ostáva [čoskoro].
 */
const SAMPLE_WOOD: Record<string, string> = {
  dub: `${DIR}/dub.jpg`,
  orech: `${DIR}/orech.jpg`,
  buk: `${DIR}/buk.jpg`,
  čerešňa: `${DIR}/ceresna.jpg`,
  oliva: `${DIR}/oliva.jpg`,
  "dub bahenný": `${DIR}/dub-bahenny.jpg`,
  brest: `${DIR}/brest.jpg`,
};

/** Je to ukážková fotka? (podľa cesty — na zobrazenie štítku [ukážka]) */
export const isSample = (src: string | null | undefined) => !!src && src.startsWith(`${DIR}/`);

/**
 * Doplní vzorky dreva položkám BEZ skutočnej fotky (len v `next dev`).
 * Mimo vývoja vráti zoznam nezmenený.
 */
export function withSpeciesSamples<T extends { img: string; species: string }>(list: T[]): T[] {
  if (!DEV_SAMPLES) return list;
  return list.map((w) => {
    const sample = !w.img || w.img.startsWith("/placeholder/") ? sampleForSpecies(w.species) : null;
    return sample ? { ...w, img: sample } : w;
  });
}

/** Vzorka pre druh dreva, alebo null (mimo vývoja vždy null). */
export function sampleForSpecies(species: string | null | undefined): string | null {
  if (!DEV_SAMPLES || !species) return null;
  return SAMPLE_WOOD[species.trim().toLowerCase()] ?? null;
}
