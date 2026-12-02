// ============================================================
// POST /api/admin/auth/login — prihlásenie menom a heslom (fáza 4)
// ============================================================
// Poradie: Origin → limit pokusov (DB) → overenie hesla → session.
//  - chybová hláška je VŽDY rovnaká („Nesprávne meno alebo heslo"),
//    aby sa nedalo zistiť, ktoré meno existuje; pri neexistujúcom mene
//    sa aj tak počíta scrypt (rovnaký čas odpovede, lib/auth/password),
//  - po 10 pokusoch za 15 minút (z jednej IP alebo na jedno meno) 429,
//  - úspech: nová session (30 dní), cookie, záznam v histórii.
// Odpoveď hovorí, či si účet musí najprv zmeniť heslo.
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { adminUsersTable } from "@/lib/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, cookieOptions, createSession } from "@/lib/auth/session";
import { attemptKeys, clearAttempts, clientIp, registerAttempt } from "@/lib/auth/rateLimit";
import { sameOrigin } from "@/lib/auth/guard";
import { logActivity } from "@/lib/admin/activity";
import { fail, readJson } from "@/lib/admin/http";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail(403, "Požiadavka neprišla z tejto stránky.");
  const body = await readJson(req, 4 * 1024);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password || username.length > 60 || password.length > 200) {
    return fail(400, "Zadaj meno aj heslo.");
  }

  const keys = attemptKeys(clientIp(req.headers), username);
  if (await registerAttempt(keys)) {
    return fail(429, "Príliš veľa pokusov. Skús to znova o 15 minút.");
  }

  const [user] = await db
    .select()
    .from(adminUsersTable)
    .where(sql`lower(${adminUsersTable.username}) = ${username.toLowerCase()}`);
  const ok = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !ok) return fail(401, "Nesprávne meno alebo heslo.");

  await clearAttempts(keys);
  const { token, expiresAt } = await createSession(user.id, req.headers.get("user-agent"));
  await db.update(adminUsersTable).set({ lastLoginAt: sql`now()` }).where(eq(adminUsersTable.id, user.id));
  await logActivity(user.id, "login", "account", user.id, user.username);

  const res = NextResponse.json({ ok: true, mustChangePassword: user.mustChangePassword });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  return res;
}
