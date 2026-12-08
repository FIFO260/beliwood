// ============================================================
// lib/stats/classify.ts — čisté pomocné funkcie pre štatistiky
// ============================================================
// PREČO samostatný súbor bez databázy: dá sa otestovať jednotkovým
// testom (classify.test.ts, `npm run test:unit`).
//
// SÚKROMIE (Filip 2026-12-08): z User-Agent sa zisťuje len HRUBÝ typ
// zariadenia (mobil / tablet / počítač) a či ide o robota. Samotný UA
// sa nikam neukladá a nič z neho nevstupuje do kľúča riadku.
// ============================================================

import { locales, type Locale } from "@/lib/i18n-config";
import { parseId } from "@/lib/works";

export type Device = "mobile" | "tablet" | "desktop";

// Typické roboty, náhľady odkazov a automatizácie. Prázdny UA = robot.
const BOT_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|preview|facebookexternalhit|embedly|whatsapp|telegram|curl|wget|python|httpclient|axios|node-fetch|go-http|monitor|uptime|pingdom|gtmetrix/i;

export function isBot(ua: string | null | undefined): boolean {
  if (!ua || !ua.trim()) return true;
  return BOT_RE.test(ua);
}

/** Hrubý typ zariadenia z User-Agent (iPadOS sa hlási ako Mac — to sa nerozlíši). */
export function deviceType(ua: string): Device {
  if (/ipad|tablet|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  if (/mobi|iphone|ipod|android|windows phone/i.test(ua)) return "mobile";
  return "desktop";
}

export const isLocale = (v: unknown): v is Locale =>
  typeof v === "string" && (locales as readonly string[]).includes(v);

/** Slová jednoduchých stránok, ktoré sa počítajú (bez jazyka v adrese). */
const STATIC_PATHS = new Set(["/", "/portfolio", "/materialy", "/o-mne", "/kontakt", "/ochrana-udajov"]);

export type TrackedPath =
  | { path: string; kind: "page" }
  | { path: string; kind: "work"; workId: number }
  | { path: string; kind: "material" };

/**
 * Overí cestu (bez jazyka, napr. "/portfolio/12") proti zoznamu povolených
 * verejných stránok. Čokoľvek iné → null (404, /admin, /dev, košík, odpad),
 * takže cez endpoint sa do tabuľky nedajú dostať vymyslené cesty.
 * Existenciu diela / druhu overuje až volajúci (potrebuje databázu).
 */
export function normalizePath(raw: unknown): TrackedPath | null {
  if (typeof raw !== "string" || raw.length > 100 || !raw.startsWith("/")) return null;
  // jediné prípustné znaky: písmená, čísla, pomlčka, lomka (žiadne ?, #, %, ..)
  if (!/^[a-z0-9\-/]+$/.test(raw)) return null;
  const path = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  if (STATIC_PATHS.has(path)) return { path, kind: "page" };

  const work = /^\/portfolio\/([^/]+)$/.exec(path);
  if (work) {
    const id = parseId(work[1]);
    // staré adresy „v10" sa presmerujú (308), samostatne sa nepočítajú
    if (id && !id.startsWith("v")) return { path, kind: "work", workId: Number(id) };
    return null;
  }
  if (/^\/materialy\/[a-z0-9-]{1,60}$/.test(path)) return { path, kind: "material" };
  return null;
}
