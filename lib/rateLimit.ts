// ============================================================
// lib/rateLimit.ts — jednoduchý in-memory rate limiter podľa IP
// ============================================================
// Používa sa na endpointoch, kde chceme obmedziť počet requestov
// z jednej IP adresy za časové okno — dnes len /api/order (vypnuté
// objednávky). Prihlásenie do adminu má vlastný limit v DB
// (lib/auth/rateLimit.ts); starý spoločný login je od 2026-12-06 preč.
//
// POZOR: Map žije len v pamäti jednej serverless inštancie. Na Verceli
// môže bežať viac inštancií naraz, takže útočník ktorý trafí rôzne
// inštancie môže limit čiastočne obísť. Pre malý projekt je to ale
// stále užitočná prvá obranná vrstva (zastaví jednoduché boty/skripty).
// Pre "tvrdú" ochranu by bolo treba Redis/Upstash alebo Vercel WAF.

import type { NextRequest } from "next/server";
import { clientIp } from "@/lib/auth/clientIp";

interface Bucket {
  count: number;
  resetAt: number;
}

// Jedna spoločná mapa pre celý modul — každý "name" (napr. "login", "order")
// má vlastný nezávislý counter, aj keď zdieľajú tú istú Map.
const buckets = new Map<string, Bucket>();

/**
 * IP adresa klienta — rovnaké pravidlá ako prihlásenie (lib/auth/clientIp.ts):
 * v produkcii len hlavičky od Vercelu, nikdy x-forwarded-for od klienta
 * (predtým sa brala ako prvá → limit sa dal obísť inou „IP" pri každom pokuse).
 */
export function getClientIp(req: NextRequest): string {
  return clientIp(req.headers);
}

/**
 * Skontroluje a zaznamená jeden pokus pre daný kľúč (napr. `order:1.2.3.4`).
 * Vráti { allowed: false, retryAfter } ak klient prekročil limit v okne.
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const rec = buckets.get(key);

  if (!rec || now > rec.resetAt) {
    // Nová alebo expirovaná bucket — začíname počítať odznova
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  rec.count++;
  if (rec.count > maxAttempts) {
    return { allowed: false, retryAfter: Math.ceil((rec.resetAt - now) / 1000) };
  }
  return { allowed: true };
}
