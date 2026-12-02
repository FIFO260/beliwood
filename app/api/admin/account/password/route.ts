// ============================================================
// POST /api/admin/account/password — zmena vlastného hesla
// ============================================================
// { current, next }: overí súčasné heslo, nové musí mať aspoň 12 znakov
// a líšiť sa od súčasného. Po zmene sa zmažú VŠETKY ostatné session
// používateľa (ak niekto heslo poznal, je odhlásený) a zruší sa povinná
// zmena hesla. Povolené aj počas povinnej zmeny (allowMustChange).
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { adminUsersTable } from "@/lib/db/schema";
import { requireAdmin, withRenewedCookie } from "@/lib/auth/guard";
import { MIN_PASSWORD_LENGTH, hashPassword, verifyPassword } from "@/lib/auth/password";
import { deleteUserSessions } from "@/lib/auth/session";
import { logActivity } from "@/lib/admin/activity";
import { fail, readJson } from "@/lib/admin/http";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req, { allowMustChange: true });
  if (auth instanceof NextResponse) return auth;
  if (auth.userId === null) return fail(400, "Starý spoločný login nemá vlastné heslo.");

  const body = await readJson(req, 4 * 1024);
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (next.length < MIN_PASSWORD_LENGTH || next.length > 200) {
    return fail(400, `Nové heslo musí mať aspoň ${MIN_PASSWORD_LENGTH} znakov.`);
  }
  if (next === current) return fail(400, "Nové heslo musí byť iné ako súčasné.");

  const [user] = await db.select().from(adminUsersTable).where(eq(adminUsersTable.id, auth.userId));
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    return fail(400, "Súčasné heslo nie je správne.");
  }

  await db
    .update(adminUsersTable)
    .set({ passwordHash: await hashPassword(next), mustChangePassword: false })
    .where(eq(adminUsersTable.id, user.id));
  await deleteUserSessions(user.id, auth.sessionId ?? undefined);
  await logActivity(user.id, "password", "account", user.id, user.username);
  return withRenewedCookie(NextResponse.json({ ok: true }), auth, req);
}
