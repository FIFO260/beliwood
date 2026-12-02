// ============================================================
// POST /api/admin/works/[id]/cutout — nahrať výrez pre hero
// ============================================================
// Akékoľvek PNG/WebP s PRIEHĽADNÝM pozadím (napr. z galérie mobilu:
// Samsung Galéria — podržať predmet → Uložiť ako obrázok). Server
// overí priehľadnosť (lib/admin/image.ts processCutout). Poloha a
// veľkosť sa potom nastavia v náhľade hero (PATCH works/[id] cutout).
// Starý výrez sa zmaže až po uložení nového.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { setWorkCutout, workExists } from "@/lib/admin/repo";
import { processCutout } from "@/lib/admin/image";
import { fail, parseIdParam } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

export const POST = adminRoute<{ id: string }>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const work = await workExists(id);
  if (!work) return fail(404, "Dielo neexistuje.");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Súbor sa nepodarilo prijať — skús menší obrázok.");
  }
  const cut = await processCutout(form.get("file"));
  const old = await setWorkCutout(id, cut.url);
  await deleteFiles([old]);
  await logActivity(ctx.userId, "update", "work", id, `${work.name} — výrez`);
  revalidatePublic();
  return NextResponse.json({ cutout: { url: cut.url, x: 50, y: 60, scale: 45 } }, { status: 201 });
});
