// ============================================================
// /api/admin/account/sessions — zariadenia, kde som prihlásený
// ============================================================
// GET    → zoznam vlastných session (prehliadač, posledné použitie,
//          „toto zariadenie"); ID sa ukazuje len skrátené (8 znakov
//          odtlačku — nie je to token, nedá sa ním prihlásiť).
// DELETE → { id } odhlási jedno zariadenie, { all: true } všetky
//          OKREM aktuálneho („Odhlásiť všade" pri stratenom mobile).
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { and, desc, eq, like } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { adminSessionsTable } from "@/lib/db/schema";
import { requireAdmin, withRenewedCookie } from "@/lib/auth/guard";
import { deleteUserSessions } from "@/lib/auth/session";
import { logActivity } from "@/lib/admin/activity";
import { fail, readJson } from "@/lib/admin/http";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;
  if (auth.userId === null) return NextResponse.json({ sessions: [] });
  const rows = await db
    .select()
    .from(adminSessionsTable)
    .where(eq(adminSessionsTable.userId, auth.userId))
    .orderBy(desc(adminSessionsTable.lastSeenAt));
  const sessions = rows.map((s) => ({
    id: s.id.slice(0, 8),
    userAgent: s.userAgent,
    createdAt: s.createdAt,
    lastSeenAt: s.lastSeenAt,
    current: s.id === auth.sessionId,
  }));
  return withRenewedCookie(NextResponse.json({ sessions }), auth, req);
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;
  if (auth.userId === null || !auth.sessionId) return fail(400, "Starý spoločný login nemá zariadenia.");
  const body = await readJson(req, 1024);
  if (body?.all === true) {
    await deleteUserSessions(auth.userId, auth.sessionId);
  } else if (typeof body?.id === "string" && /^[0-9a-f]{8}$/.test(body.id)) {
    if (auth.sessionId.startsWith(body.id)) return fail(400, "Aktuálne zariadenie odhlás tlačidlom Odhlásiť.");
    await db
      .delete(adminSessionsTable)
      .where(and(eq(adminSessionsTable.userId, auth.userId), like(adminSessionsTable.id, `${body.id}%`)));
  } else {
    return fail(400, "Chýba zariadenie.");
  }
  await logActivity(auth.userId, "logout", "account", auth.userId, body?.all ? "všade" : "zariadenie");
  return withRenewedCookie(NextResponse.json({ ok: true }), auth, req);
}
