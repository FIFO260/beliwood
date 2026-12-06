// ============================================================
// lib/auth/password.ts — hashovanie hesiel (scrypt)
// ============================================================
// Heslo sa NIKDY neukladá v čitateľnej podobe. Ukladá sa:
//   scrypt$N$r$p$<soľ base64>$<hash base64>
//  - scrypt = funkcia zámerne POMALÁ a náročná na pamäť → hádanie
//    hesiel z uniknutej databázy je drahé (vstavaná v node:crypto,
//    žiadna nová knižnica),
//  - soľ = 16 náhodných bajtov pre každé heslo → dve rovnaké heslá
//    majú rôzny hash a predpočítané tabuľky nefungujú,
//  - N, r, p sú uložené pri hashi → dajú sa neskôr zvýšiť bez toho,
//    aby staré heslá prestali fungovať.
// Porovnanie cez timingSafeEqual (čas nezávisí od toho, koľko
// znakov sedí).
// ============================================================

import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

const N = 2 ** 15; // náročnosť (~32 MB pamäte, ~100 ms)
const R = 8;
const P = 1;
const KEYLEN = 64;
const MAXMEM = 64 * 1024 * 1024;

/** Minimálna dĺžka nového hesla (Filip 2026-12-02: 12 znakov). */
export const MIN_PASSWORD_LENGTH = 12;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

// Hash, proti ktorému overujeme, keď meno NEEXISTUJE — aby odpoveď
// trvala rovnako dlho a útočník nezistil, ktoré mená existujú.
let dummyHash: Promise<string> | null = null;
const getDummy = () => (dummyHash ??= hashPassword(randomBytes(16).toString("hex")));

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const target = stored ?? (await getDummy());
  const parts = target.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAXMEM,
  });
  // dĺžky sú vždy rovnaké (KEYLEN), timingSafeEqual by inak hodil chybu
  const ok = actual.length === expected.length && timingSafeEqual(actual, expected);
  return ok && stored !== null;
}
