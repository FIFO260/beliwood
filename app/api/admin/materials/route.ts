// ============================================================
// /api/admin/materials — zoznam (GET) a nový materiál (POST { name })
// ============================================================
// Kľúč do adresy (/materialy/dub-bahenny) vznikne zo slovenského
// názvu a potom sa už nemení (staré odkazy by prestali fungovať).
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin/route";
import { createMaterial, listMaterials } from "@/lib/admin/repo";
import { materialKey } from "@/lib/admin/validate";
import { fail, readJson } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

export const GET = adminRoute(async () => NextResponse.json({ materials: await listMaterials() }));

export const POST = adminRoute(async (req, ctx) => {
  const body = await readJson(req, 4 * 1024);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) return fail(400, "Zadaj názov materiálu (najviac 100 znakov).");
  const key = materialKey(name);
  if (!key) return fail(400, "Z názvu sa nedá vytvoriť adresa.");
  const id = await createMaterial(name, key);
  await logActivity(ctx.userId, "create", "material", id, name);
  return NextResponse.json({ id, key }, { status: 201 });
});
