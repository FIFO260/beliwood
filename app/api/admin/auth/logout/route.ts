// ============================================================
// POST /api/admin/auth/logout — odhlásenie z tohto zariadenia
// ============================================================
// Zmaže session v DB (cookie tým stratí platnosť aj keby ju niekto
// skopíroval) a vymaže cookie v prehliadači. Funguje aj pri povinnej
// zmene hesla (allowMustChange).
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { SESSION_COOKIE, deleteSession } from "@/lib/auth/session";
import { logActivity } from "@/lib/admin/activity";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req, { allowMustChange: true });
  if (auth instanceof NextResponse) return auth;
  if (auth.sessionId) {
    await deleteSession(auth.sessionId);
    await logActivity(auth.userId, "logout", "account", auth.userId, auth.username);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  // prechodne: aj starý spoločný login
  res.cookies.delete("admin_token");
  return res;
}
