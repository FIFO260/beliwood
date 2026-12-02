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
export type PlaceId = "hero" | "selected" | "timeline" | "card" | "detail";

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
  selected: { label: "Vybrané práce", ratio: { phone: 3 / 2, desktop: 3 / 2 } },
  // Timeline: tvary 4/3, 3/4, 3/2, 1/1 — typický stred
  timeline: { label: "Časová os", ratio: { phone: 4 / 3, desktop: 4 / 3 } },
  // CursorPreview (náhľad ďalšieho diela): 4/5
  card: { label: "Karta", ratio: { phone: 4 / 5, desktop: 4 / 5 } },
  // portfolio/[id]: prvá fotka 4/5 na mobile, na desktope takmer celá obrazovka
  detail: { label: "Detail", ratio: { phone: 4 / 5, desktop: 1440 / 880 } },
};

/**
 * Ako veľmi sa môže pomer fotky líšiť od pomeru rámu, kým je ešte
 * výrez v poriadku. 1,5 = fotka 3:2 v štvorci ešte „celá", 4:3 v 3:2 výrez.
 * Ladí sa na skutočných perách (prototyp /dev/framing).
 */
export const AUTO_THRESHOLD = 1.5;

/**
 * Pozadie pod „celou fotkou": "tone" = tón diela, "blur" = malá
 * rozmazaná kópia fotky. Rozhodne sa JEDNOU pre celý web po porovnaní
 * v prehliadači (Filip), nie po fotkách.
 */
export type FrameBackground = "tone" | "blur";
export const FRAME_BACKGROUND: FrameBackground = "tone";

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

  const fit = photo.fit ?? "auto";
  if (fit === "cover") return cover;
  if (fit === "contain") return contain;

  const photoRatio = photo.width / photo.height;
  const factor = Math.max(photoRatio / frameRatio, frameRatio / photoRatio);
  return factor > AUTO_THRESHOLD ? contain : cover;
}

/** Pomer rámu pre miesto a šírku zariadenia. */
export function placeRatio(place: PlaceId, device: "phone" | "desktop"): number {
  return PLACES[place].ratio[device];
}
