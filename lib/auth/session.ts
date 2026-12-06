// ============================================================
// lib/auth/session.ts — prihlásenia (session) uložené v databáze
// ============================================================
// AKO TO FUNGUJE:
//  1) po prihlásení vznikne NÁHODNÝ token (32 bajtov) → ide do cookie,
//  2) do databázy (admin_sessions) sa uloží len jeho SHA-256 odtlačok,
//  3) pri každej požiadavke sa odtlačok z cookie vyhľadá v DB.
// Vďaka tomu:
//  - odhlásenie naozaj funguje (riadok sa zmaže → cookie je bezcenná),
//  - „Odhlásiť všade" zmaže všetky riadky používateľa (stratený mobil),
//  - keby niekto ukradol zálohu DB, cookie z nej nezloží.
// Predtým bol token konštantný HMAC z hesla — platil navždy a nedal sa
// zrušiť (review 2026-11-29 #7).
//
// PLATNOSŤ: 30 dní, „posuvná" (Filip 2026-12-02) — každé použitie ju
// predĺži, ale do DB sa zapisuje najviac raz za hodinu (šetrí zápisy).
//
// COOKIE: httpOnly (JavaScript na stránke ju neprečíta), secure (len
// HTTPS), sameSite=strict (iný web ju nepošle), v produkcii s predponou
// __Host- (prehliadač ju prijme len z tejto domény, cez HTTPS, path=/).
// ============================================================

import { createHash, randomBytes } from "node:crypto";
import { and, eq, lt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { adminSessionsTable, adminUsersTable } from "@/lib/db/schema";

export const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const SLIDE_EVERY_MS = 60 * 60 * 1000; // predĺženie najviac raz za hodinu

const PROD = process.env.NODE_ENV === "production";
/** Názov cookie; __Host- vyžaduje HTTPS, preto len v produkcii. */
export const SESSION_COOKIE = PROD ? "__Host-bw_admin" : "bw_admin";

export function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: PROD,
    sameSite: "strict" as const,
    path: "/",
    expires,
  };
}

/** SHA-256 v hex — odtlačok tokenu, ktorý sa ukladá do DB. */
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** „Chrome · Android" z hlavičky User-Agent (nie celý reťazec). */
export function shortUserAgent(ua: string | null): string | null {
  if (!ua) return null;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Prehliadač";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}

export interface SessionUser {
  sessionId: string;
  userId: number;
  username: string;
  mustChangePassword: boolean;
}

/** Nová session → vráti token pre cookie a dátum vypršania. */
export async function createSession(userId: number, userAgent: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  await db.insert(adminSessionsTable).values({
    id: sha256(token),
    userId,
    expiresAt,
    userAgent: shortUserAgent(userAgent),
  });
  // príležitostne upratať staré (vypršané) session všetkých používateľov
  await db.delete(adminSessionsTable).where(lt(adminSessionsTable.expiresAt, new Date()));
  return { token, expiresAt };
}

/**
 * Session podľa tokenu z cookie, alebo null. Vypršanú zmaže; platnú
 * „posunie" (najviac raz za hodinu). Vráti aj nový dátum vypršania,
 * aby volajúci mohol obnoviť cookie.
 */
export async function readSession(token: string | undefined): Promise<(SessionUser & { renewedUntil?: Date }) | null> {
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const [row] = await db
    .select({
      sessionId: adminSessionsTable.id,
      userId: adminSessionsTable.userId,
      expiresAt: adminSessionsTable.expiresAt,
      lastSeenAt: adminSessionsTable.lastSeenAt,
      username: adminUsersTable.username,
      mustChangePassword: adminUsersTable.mustChangePassword,
    })
    .from(adminSessionsTable)
    .innerJoin(adminUsersTable, eq(adminUsersTable.id, adminSessionsTable.userId))
    .where(eq(adminSessionsTable.id, id));
  if (!row) return null;
  const now = Date.now();
  if (row.expiresAt.getTime() <= now) {
    await db.delete(adminSessionsTable).where(eq(adminSessionsTable.id, id));
    return null;
  }
  const user: SessionUser & { renewedUntil?: Date } = {
    sessionId: row.sessionId,
    userId: row.userId,
    username: row.username,
    mustChangePassword: row.mustChangePassword,
  };
  if (now - row.lastSeenAt.getTime() > SLIDE_EVERY_MS) {
    const expiresAt = new Date(now + SESSION_DAYS * DAY_MS);
    await db
      .update(adminSessionsTable)
      .set({ expiresAt, lastSeenAt: sql`now()` })
      .where(eq(adminSessionsTable.id, id));
    user.renewedUntil = expiresAt;
  }
  return user;
}

export async function deleteSession(sessionId: string) {
  await db.delete(adminSessionsTable).where(eq(adminSessionsTable.id, sessionId));
}

/** „Odhlásiť všade" / po zmene hesla — voliteľne okrem aktuálnej session. */
export async function deleteUserSessions(userId: number, exceptSessionId?: string) {
  await db
    .delete(adminSessionsTable)
    .where(
      exceptSessionId
        ? and(eq(adminSessionsTable.userId, userId), ne(adminSessionsTable.id, exceptSessionId))
        : eq(adminSessionsTable.userId, userId),
    );
}
