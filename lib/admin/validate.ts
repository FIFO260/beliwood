// ============================================================
// lib/admin/validate.ts — overenie dát z admin formulárov
// ============================================================
// NEDÔVERUJ DÁTAM Z KLIENTA (CLAUDE.md): každé pole sa tu skontroluje
// a orezáva skôr, než ide do databázy. Funkcie vracajú buď
// { ok: true, value } s očisteným objektom, alebo { ok: false, error }
// so zrozumiteľnou slovenskou hláškou pre admin.
//
// Prázdny reťazec = null (napr. nevyplnený anglický názov → web ukáže
// slovenský). Neznáme polia sa ticho ignorujú (do DB nejdú).
// ============================================================

import { isHexColor } from "@/lib/photoColor";
import type { HeroPhotos, HomeContent, I18nText } from "@/lib/db/schema";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });

export const LANGS = ["sk", "en", "de", "pl"] as const;
export const GROUPS = ["nabytok", "doplnky", "objekty", "material"] as const;
export const STATUSES = ["draft", "published", "archived"] as const;

/** Text: orezaný, prázdny = null; príliš dlhý = chyba. */
function str(v: unknown, max: number, label: string): Result<string | null> {
  if (v === null || v === undefined) return { ok: true, value: null };
  if (typeof v !== "string") return bad(`${label}: neplatná hodnota.`);
  const t = v.trim();
  if (t.length > max) return bad(`${label}: najviac ${max} znakov.`);
  return { ok: true, value: t || null };
}

/** Text v 4 jazykoch; skRequired = slovenčina povinná. */
export function i18n(v: unknown, max: number, label: string, skRequired: boolean): Result<I18nText | null> {
  if (v === null || v === undefined) {
    return skRequired ? bad(`${label}: slovenský text je povinný.`) : { ok: true, value: null };
  }
  if (typeof v !== "object" || Array.isArray(v)) return bad(`${label}: neplatná hodnota.`);
  const o = v as Record<string, unknown>;
  const out: Record<string, string | null> = {};
  for (const l of LANGS) {
    const r = str(o[l], max, `${label} (${l.toUpperCase()})`);
    if (!r.ok) return r;
    out[l] = r.value;
  }
  if (!out.sk) {
    if (skRequired) return bad(`${label}: slovenský text je povinný.`);
    // bez slovenčiny nemá zmysel ukladať iné jazyky
    return { ok: true, value: null };
  }
  return { ok: true, value: { sk: out.sk, en: out.en, de: out.de, pl: out.pl } };
}

const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

// ─── Dielo ──────────────────────────────────────────────────

export interface WorkPatch {
  status?: (typeof STATUSES)[number];
  group?: (typeof GROUPS)[number];
  name?: I18nText;
  description?: I18nText | null;
  wood?: string | null;
  materialNote?: string | null;
  year?: number | null;
  dimensions?: string | null;
  /** null = „Reset" na prvú farbu hlavnej fotky */
  tone?: string | null;
  // výrez pre hero už nie je na diele, ale na fotke (2026-12-08) →
  // validateCutoutPos nižšie, endpoint works/[id]/photos/[photoId]/cutout
}

/** Poloha a veľkosť výrezu v % fotky. */
export interface CutoutPos {
  x: number;
  y: number;
  scale: number;
}

/**
 * Výrez fotky (PATCH …/photos/[photoId]/cutout): null = odstrániť,
 * inak poloha stredu (x, y) a šírka (scale) v % fotky. Rozsah je širší
 * ako 0–100, aby predmet mohol presahovať okraj fotky.
 */
export function validateCutoutPos(body: unknown): Result<CutoutPos | null> {
  if (body === null) return { ok: true, value: null };
  const o = (body ?? {}) as Record<string, unknown>;
  const num = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (!num(o.x, -50, 150) || !num(o.y, -50, 150) || !num(o.scale, 5, 300)) return bad("Neplatná poloha výrezu.");
  return { ok: true, value: { x: o.x as number, y: o.y as number, scale: o.scale as number } };
}

/** Čiastočná úprava diela (PATCH) — overí len polia, ktoré prišli. */
export function validateWorkPatch(body: Record<string, unknown>): Result<WorkPatch> {
  const out: WorkPatch = {};
  if ("status" in body) {
    if (!oneOf(body.status, STATUSES)) return bad("Neplatný stav.");
    out.status = body.status;
  }
  if ("group" in body) {
    if (!oneOf(body.group, GROUPS)) return bad("Neplatná skupina.");
    out.group = body.group;
  }
  if ("name" in body) {
    const r = i18n(body.name, 200, "Názov", true);
    if (!r.ok) return r;
    out.name = r.value!;
  }
  if ("description" in body) {
    const r = i18n(body.description, 4000, "Popis", false);
    if (!r.ok) return r;
    out.description = r.value;
  }
  if ("wood" in body) {
    if (body.wood !== null && (typeof body.wood !== "string" || !/^[a-z0-9-]{1,60}$/.test(body.wood))) {
      return bad("Neplatné drevo.");
    }
    out.wood = (body.wood as string | null) || null;
  }
  if ("materialNote" in body) {
    const r = str(body.materialNote, 200, "Materiál");
    if (!r.ok) return r;
    out.materialNote = r.value;
  }
  if ("year" in body) {
    const y = body.year;
    const max = new Date().getFullYear() + 1;
    if (y !== null && (typeof y !== "number" || !Number.isInteger(y) || y < 1950 || y > max)) {
      return bad(`Rok: celé číslo 1950–${max}, alebo prázdne.`);
    }
    out.year = y as number | null;
  }
  if ("dimensions" in body) {
    const r = str(body.dimensions, 100, "Rozmery");
    if (!r.ok) return r;
    out.dimensions = r.value;
  }
  if ("tone" in body) {
    if (body.tone !== null && !isHexColor(body.tone)) return bad("Neplatná farba.");
    out.tone = body.tone === null ? null : (body.tone as string).toLowerCase();
  }
  // „cutout" sa tu už neprijíma — starý klient by poslal polohu do
  // prázdna, preto radšej jasná chyba než tiché ignorovanie
  if ("cutout" in body) return bad("Výrez sa nastavuje pri fotke, nie pri diele.");
  return { ok: true, value: out };
}

// ─── Materiál ───────────────────────────────────────────────

export interface MaterialPatch {
  status?: (typeof STATUSES)[number];
  name?: I18nText;
  character?: I18nText | null;
  text?: I18nText | null;
  sortOrder?: number;
}

export function validateMaterialPatch(body: Record<string, unknown>): Result<MaterialPatch> {
  const out: MaterialPatch = {};
  if ("status" in body) {
    if (!oneOf(body.status, STATUSES)) return bad("Neplatný stav.");
    out.status = body.status;
  }
  if ("name" in body) {
    const r = i18n(body.name, 100, "Názov", true);
    if (!r.ok) return r;
    out.name = r.value!;
  }
  if ("character" in body) {
    const r = i18n(body.character, 80, "Charakter", false);
    if (!r.ok) return r;
    out.character = r.value;
  }
  if ("text" in body) {
    const r = i18n(body.text, 4000, "Popis", false);
    if (!r.ok) return r;
    out.text = r.value;
  }
  if ("sortOrder" in body) {
    const n = body.sortOrder;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 999) return bad("Neplatné poradie.");
    out.sortOrder = n;
  }
  return { ok: true, value: out };
}

/** Kľúč nového materiálu: „Dub bahenný" → „dub-bahenny". */
export function materialKey(name: string): string | null {
  const key = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return /^[a-z0-9-]{1,60}$/.test(key) ? key : null;
}

// ─── Domovská stránka ───────────────────────────────────────

/** Žiadna fotka hero pre žiadnu tému (= použije sa hlavná fotka diela). */
export const EMPTY_HERO_PHOTOS: HeroPhotos = { original: null, dark: null, light: null };

/** Prázdne nastavenia (nič nevybraté → web použije zálohy). */
export const EMPTY_CONTENT: HomeContent = {
  heroWorkId: null,
  heroPhotos: EMPTY_HERO_PHOTOS,
  selectedWorkIds: [],
  intro: null,
  about: { p1: null, p2: null },
  portraitUrl: null,
};

/**
 * Doplní chýbajúce polia v nastaveniach uložených staršou verziou webu
 * (napr. heroPhotos pribudlo 2026-12-08). Číta sa z DB → nedôverujeme
 * tvaru, ale nevyhadzujeme chybu (stránka sa musí vykresliť).
 */
export function normalizeHomeContent(c: Partial<HomeContent> | null | undefined): HomeContent {
  const hp = (c?.heroPhotos ?? {}) as Partial<Record<keyof HeroPhotos, unknown>>;
  const photoId = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
  return {
    ...EMPTY_CONTENT,
    ...(c ?? {}),
    heroPhotos: { original: photoId(hp.original), dark: photoId(hp.dark), light: photoId(hp.light) },
  };
}

const ids = (v: unknown, max: number): number[] | null => {
  if (!Array.isArray(v) || v.length > max) return null;
  const out: number[] = [];
  for (const x of v) {
    if (typeof x !== "number" || !Number.isInteger(x) || x < 1 || out.includes(x)) return null;
    out.push(x);
  }
  return out;
};

/**
 * Obsah domovskej stránky (review 2026-11-29 #5: predtým sa ukladalo
 * čokoľvek). Existenciu a zverejnenie diel kontroluje endpoint.
 * portraitUrl musí byť naša nahraná adresa (isOwnUrl).
 */
export function validateHomeContent(body: Record<string, unknown>, isOwnUrl: (u: string) => boolean): Result<HomeContent> {
  const hero = body.heroWorkId;
  if (hero !== null && (typeof hero !== "number" || !Number.isInteger(hero) || hero < 1)) return bad("Neplatné dielo v hero.");
  const selected = ids(body.selectedWorkIds, 5);
  if (!selected) return bad("Vybrané práce: najviac 5 rôznych diel.");
  const intro = i18n(body.intro, 600, "Úvodný odsek", false);
  if (!intro.ok) return intro;
  const about = (body.about ?? {}) as Record<string, unknown>;
  const p1 = i18n(about.p1, 1500, "O mne — 1. odsek", false);
  if (!p1.ok) return p1;
  const p2 = i18n(about.p2, 1500, "O mne — 2. odsek", false);
  if (!p2.ok) return p2;
  const portrait = body.portraitUrl;
  if (portrait !== null && portrait !== undefined && (typeof portrait !== "string" || !isOwnUrl(portrait))) {
    return bad("Neplatný portrét.");
  }
  // fotka hero pre každú tému: celé kladné číslo (id fotky) alebo null.
  // Či fotka existuje a patrí zverejnenému dielu, overí endpoint.
  const hpRaw = (body.heroPhotos ?? {}) as Record<string, unknown>;
  const heroPhotos = { ...EMPTY_HERO_PHOTOS };
  for (const k of ["original", "dark", "light"] as const) {
    const v = hpRaw[k] ?? null;
    if (v !== null && (typeof v !== "number" || !Number.isInteger(v) || v < 1)) return bad("Neplatná fotka v hero.");
    heroPhotos[k] = v as number | null;
  }
  return {
    ok: true,
    value: {
      heroWorkId: (hero as number | null) ?? null,
      heroPhotos,
      selectedWorkIds: selected,
      intro: intro.value,
      about: { p1: p1.value, p2: p2.value },
      portraitUrl: (portrait as string | null | undefined) ?? null,
    },
  };
}

// ─── Rámovanie fotky (fáza 4b) ──────────────────────────────

/** fit: null = Auto; ohnisko v % fotky (0–100). */
export interface PhotoFraming {
  fit: "cover" | "contain" | null;
  focalX: number;
  focalY: number;
}

/**
 * { fit: "auto" | "cover" | "contain", focalX, focalY } → PhotoFraming.
 * Všetky tri polia sú povinné (editor posiela vždy celý stav), aby sa
 * čiastočná požiadavka nedala omylom uložiť ako „ohnisko 0 / 0".
 */
export function validatePhotoFraming(body: Record<string, unknown> | null): Result<PhotoFraming> {
  if (!body) return bad("Neplatná požiadavka.");
  const fit = body.fit;
  if (fit !== "auto" && fit !== "cover" && fit !== "contain") return bad("Neplatný režim fotky.");
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100 ? v : null);
  const fx = num(body.focalX);
  const fy = num(body.focalY);
  if (fx === null || fy === null) return bad("Ohnisko musí byť 0–100 %.");
  // zaokrúhlenie na 0,1 % — presnejšie to na fotke nevidno
  return {
    ok: true,
    value: { fit: fit === "auto" ? null : fit, focalX: Math.round(fx * 10) / 10, focalY: Math.round(fy * 10) / 10 },
  };
}
