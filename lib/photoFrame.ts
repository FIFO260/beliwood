// ============================================================
// lib/photoFrame.ts — JEDEN výpočet, ako sa fotka vloží do rámu
// ============================================================
// Používa ho verejný web (components/ui/Photo.tsx) AJ náhľad v admine
// (components/admin/PhotoFramingEditor.tsx), takže náhľad ukazuje
// presne to, čo uvidí návštevník (Filip 2026-12-02, fáza 4b).
//
// Problém: perá sú vysoké a tenké. Pevný pomer rámu + `object-cover`
// by z nich ukázal len prostredný kúsok. Preto má každá fotka režim:
//  - "auto"    (predvolené, nič sa nenastavuje): ak sa pomer fotky
//              výrazne líši od pomeru rámu → CELÁ fotka na pozadí,
//              inak výrez (cover),
//  - "cover"   výrez podľa ohniska (focal point),
//  - "contain" celá fotka na pozadí.
// HERO je vždy cover (celá obrazovka) — používa len ohnisko.
//
// Čistý modul bez Reactu a bez prístupu k DB → dá sa importovať
// z servera aj z klienta.
// ============================================================

/** Miesta na webe, kde sa fotka diela ukazuje. */
export type PlaceId = "hero" | "selected" | "timeline" | "card" | "detail" | "gallery";

export type FitSetting = "auto" | "cover" | "contain";

export interface FrameInput {
  width: number;
  height: number;
  /** null = auto */
  fit?: FitSetting | null;
  /** ohnisko v % (0–100), predvolene stred */
  focalX?: number | null;
  focalY?: number | null;
}

export interface PlaceSpec {
  label: string;
  /** vlastný prah pre toto miesto (inak AUTO_THRESHOLD) */
  threshold?: number;
  /** pomer šírka/výška rámu na telefóne a na stolnom počítači */
  ratio: { phone: number; desktop: number };
}

/**
 * Pomery rámov podľa skutočných rozložení (komentár = odkiaľ).
 * Časová os má viac tvarov (Timeline.tsx SHAPES) — volajúci môže
 * pomer rámu dať priamo cez `ratio`.
 */
export const PLACES: Record<PlaceId, PlaceSpec> = {
  // HomeHero: celá obrazovka — telefón ~9:19, počítač ~16:10
  hero: { label: "Hero", ratio: { phone: 390 / 800, desktop: 1440 / 900 } },
  // SelectedWorks stack: 3/2 (pin režim je na desktope podobne široký)
  // Vybrané práce: VEĽKÝ PEVNÝ rám (Filip 2026-12-02 — tvar sa tu
  // neprispôsobuje fotke). Výrez + ohnisko; „celá fotka" len pri naozaj
  // extrémnom pomere (pero 1:2 → faktor 3), preto vyšší prah 2,5
  // (fotka 3:4 → 2,0 = ešte výrez, 1:1 → 1,5 = výrez).
  selected: { label: "Vybrané práce", ratio: { phone: 3 / 2, desktop: 3 / 2 }, threshold: 2.5 },
  // Timeline: tvary 4/3, 3/4, 3/2, 1/1 — typický stred
  timeline: { label: "Časová os", ratio: { phone: 4 / 3, desktop: 4 / 3 } },
  // CursorPreview (náhľad ďalšieho diela): 4/5
  card: { label: "Karta", ratio: { phone: 4 / 5, desktop: 4 / 5 } },
  // portfolio/[id]: prvá fotka 4/5 na mobile, na desktope takmer celá obrazovka
  detail: { label: "Detail", ratio: { phone: 4 / 5, desktop: 1440 / 880 }, threshold: 2.4 },
  // ďalšie fotky pod textom detailu (fixná hodnota len pre náhľad bez fotky)
  gallery: { label: "Galéria", ratio: { phone: 3 / 2, desktop: 3 / 2 } },
};

/**
 * Miesta, kde tvar rámu určuje FOTKA (orientácia), nie slot (Filip
 * 2026-12-02). Hero, Vybrané práce (pripnutá scéna) a prvá fotka
 * detailu majú pevné rozloženie → tam platí len výrez/celá fotka.
 */
export const ADAPTIVE_PLACES: readonly PlaceId[] = ["timeline", "card", "gallery"];
export const isAdaptive = (place: PlaceId) => ADAPTIVE_PLACES.includes(place);

/**
 * Tvar rámu z fotky:
 *  - na výšku  → 3/4 (užšia fotka ako 4:5 → 4/5), extrém (pero 1:2)
 *                sa zovrie na najvyšší povolený rám 3/5,
 *  - na šírku  → 4/3 alebo 3/2, extrém (panoráma) na najširší 16/9,
 *  - skoro štvorec → 1/1.
 * Zovreté extrémy potom v resolveFrame dostanú „celú fotku" (contain).
 */
export function adaptiveRatio(width: number, height: number): number {
  if (!width || !height) return 4 / 3;
  const r = width / height;
  if (r < 0.9) return r < 0.62 ? 3 / 5 : r < 0.78 ? 3 / 4 : 4 / 5;
  if (r <= 1.12) return 1;
  return r < 1.4 ? 4 / 3 : r < 1.65 ? 3 / 2 : 16 / 9;
}

/** Pomery rámu miesta pre danú fotku (telefón, počítač). */
/**
 * Prvá fotka detailu: na výšku (alebo štvorec) → rám podľa fotky,
 * na výšku najviac ~85svh a informácie vedľa nej; na šírku → široký
 * rám cez celú obrazovku (ako doteraz).
 */
export const detailIsPortrait = (photo: Pick<FrameInput, "width" | "height">) =>
  adaptiveRatio(photo.width, photo.height) <= 1;

/** Tvar rámu určuje fotka (adaptívne miesta + detail na výšku). */
export const usesPhotoShape = (photo: Pick<FrameInput, "width" | "height">, place: PlaceId) =>
  isAdaptive(place) || (place === "detail" && detailIsPortrait(photo));

export function frameRatios(
  photo: Pick<FrameInput, "width" | "height">,
  place: PlaceId,
  override?: { phone: number; desktop: number },
): { phone: number; desktop: number } {
  if (override) return override;
  if (usesPhotoShape(photo, place)) {
    const r = adaptiveRatio(photo.width, photo.height);
    return { phone: r, desktop: r };
  }
  return PLACES[place].ratio;
}

/**
 * Ako veľmi sa môže pomer fotky líšiť od pomeru rámu, kým je ešte
 * výrez v poriadku (Filip 2026-12-02: bočné pásy len pri naozaj
 * extrémnych pomeroch). 1,15 = po zovretí rámu (adaptiveRatio) zostane
 * „celá fotka" len pre fotky za hranicou, napr. pero 1:2 a tenšie;
 * bežná fotka na výšku/šírku dostane rám podľa seba alebo mierny výrez.
 * Ladí sa na skutočných perách (prototyp /dev/framing).
 */
export const AUTO_THRESHOLD = 1.15;

/**
 * Pozadie pod „celou fotkou": "tone" = tón diela, "blur" = malá
 * rozmazaná kópia fotky. Rozhodne sa JEDNOU pre celý web po porovnaní
 * v prehliadači (Filip), nie po fotkách.
 */
export type FrameBackground = "tone" | "blur";
export const FRAME_BACKGROUND: FrameBackground = "blur";

export interface ResolvedFrame {
  mode: "cover" | "contain";
  /** hodnota CSS object-position */
  objectPosition: string;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Vypočíta, ako sa fotka vloží do rámu daného miesta. */
export function resolveFrame(
  photo: FrameInput,
  place: PlaceId,
  frameRatio: number,
): ResolvedFrame {
  const fx = clamp(photo.focalX ?? 50);
  const fy = clamp(photo.focalY ?? 50);
  const cover: ResolvedFrame = { mode: "cover", objectPosition: `${fx}% ${fy}%` };
  const contain: ResolvedFrame = { mode: "contain", objectPosition: "50% 50%" };

  // hero je vždy cover; tak isto bez rozmerov nevieme počítať
  if (place === "hero") return cover;
  if (!photo.width || !photo.height || !frameRatio) return cover;

  // Miesta, kde tvar rámu určuje fotka (časová os, portfólio, galéria,
  // detail na výšku): NIKDY bočné pásy — vždy výrez podľa ohniska, aj pre
  // pomery za hranicou zovretia (pero 1:2 v ráme 3/5 → orež hore/dole).
  // „Celá fotka" platí len v pevných rámoch (Filip 2026-12-02).
  if (usesPhotoShape(photo, place)) return cover;

  const fit = photo.fit ?? "auto";
  if (fit === "cover") return cover;
  if (fit === "contain") return contain;

  const photoRatio = photo.width / photo.height;
  const factor = Math.max(photoRatio / frameRatio, frameRatio / photoRatio);
  return factor > (PLACES[place].threshold ?? AUTO_THRESHOLD) ? contain : cover;
}

/** Pomer rámu pre miesto a šírku zariadenia. */
export function placeRatio(place: PlaceId, device: "phone" | "desktop"): number {
  return PLACES[place].ratio[device];
}
