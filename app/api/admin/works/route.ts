// ============================================================
// /api/admin/works — zoznam diel (GET) a nové dielo (POST)
// ============================================================
// POST vytvorí KONCEPT „Nové dielo" — postup „najprv fotky" (Filip
// 2026-12-02): editor sa otvorí hneď a fotky sa nahrávajú do konceptu.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin/route";
import { createDraftWork, listWorks } from "@/lib/admin/repo";
import { logActivity } from "@/lib/admin/activity";

export const GET = adminRoute(async () => NextResponse.json({ works: await listWorks() }));

export const POST = adminRoute(async (_req, ctx) => {
  const id = await createDraftWork();
  await logActivity(ctx.userId, "create", "work", id, "Nové dielo");
  return NextResponse.json({ id }, { status: 201 });
});
