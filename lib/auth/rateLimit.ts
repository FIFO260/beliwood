// ============================================================
// lib/auth/rateLimit.ts — limit pokusov o prihlásenie (v databáze)
// ============================================================
// Najviac 10 pokusov za 15 minút — zvlášť pre IP adresu a zvlášť
// pre meno. Predtým sa počítalo v pamäti jednej inštancie servera
// (na Verceli ich beží viac a po reštarte sa limit vynuloval) a IP
// sa brala z hlavičky, ktorú si klient vie podvrhnúť (review #9).
//
// SÚKROMIE: IP adresa sa NEUKLADÁ — len jej SHA-256 odtlačok so soľou;
// riadok po 15 minútach stráca význam a raz za deň sa maže. Uvedené
// v zásadách ochrany údajov.
// ============================================================

import { lt, sql, inArray } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { loginAttemptsTable } from "@/lib/db/schema";
import { sha256 } from "./session";

export const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;
// soľ: bez nej by sa odtlačok IP dal spätne dohľadať skúšaním všetkých IP
const SALT = "beliwood-login-v1";

/**
 * IP klienta. Na Verceli je spoľahlivá hlavička x-vercel-forwarded-for
 * (nastavuje ju Vercel, klient ju neprepíše); lokálne x-real-ip /
 * x-forwarded-for.
 */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

export const attemptKeys = (ip: string, username: string) => [
  sha256(`${SALT}:ip:${ip}`),
  sha256(`${SALT}:user:${username.toLowerCase()}`),
];

/**
 * Zapíše pokus pre každý kľúč a vráti true, ak je niektorý nad limitom.
 * Jedným SQL príkazom (upsert) — správne aj pri súbežných požiadavkách.
 */
export async function registerAttempt(keys: string[]): Promise<boolean> {
  let blocked = false;
  for (const key of keys) {
    const rows = await db.execute<{ count: number }>(sql`
      insert into login_attempts (key, count, window_start) values (${key}, 1, now())
      on conflict (key) do update set
        count = case when login_attempts.window_start < now() - make_interval(mins => ${WINDOW_MINUTES})
                     then 1 else login_attempts.count + 1 end,
        window_start = case when login_attempts.window_start < now() - make_interval(mins => ${WINDOW_MINUTES})
                     then now() else login_attempts.window_start end
      returning count`);
    if (Number(rows[0]?.count ?? 0) > MAX_ATTEMPTS) blocked = true;
  }
  // upratanie: záznamy staršie ako deň už nič neznamenajú
  await db.delete(loginAttemptsTable).where(lt(loginAttemptsTable.windowStart, sql`now() - interval '1 day'`));
  return blocked;
}

/** Po úspešnom prihlásení sa počítadlá vynulujú. */
export async function clearAttempts(keys: string[]) {
  await db.delete(loginAttemptsTable).where(inArray(loginAttemptsTable.key, keys));
}
