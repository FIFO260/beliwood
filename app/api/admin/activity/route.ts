// ============================================================
// GET /api/admin/activity — posledných 100 zmien (90 dní)
// ============================================================
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, withRenewedCookie } from "@/lib/auth/guard";
import { recentActivity } from "@/lib/admin/activity";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;
  return withRenewedCookie(NextResponse.json({ activity: await recentActivity(100) }), auth, req);
}
