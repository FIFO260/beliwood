// ============================================================
// /api/admin/works/[id]/photos — nahrať fotku (POST), poradie (PATCH)
// ============================================================
// POST: jedna fotka v poli formulára „file" (prehliadač posiela po
//       jednej, 2–3 naraz). Server ju spracuje (lib/admin/image.ts:
//       otočenie, max 2400 px, JPEG bez metadát, paleta) a hneď uloží
//       do work_photos — žiadny „osirotený" súbor. Max 20 fotiek.
// PATCH: { order: [id, id, …] } — nové poradie; prvá = hlavná fotka.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, revalidatePublic } from "@/lib/admin/route";
import { MAX_PHOTOS, addWorkPhoto, reorderWorkPhotos, workExists, workPhotoCount } from "@/lib/admin/repo";
import { processPhoto } from "@/lib/admin/image";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

type P = { id: string };

export const POST = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const work = await workExists(id);
  if (!work) return fail(404, "Dielo neexistuje.");
  if ((await workPhotoCount(id)) >= MAX_PHOTOS) return fail(400, `Dielo môže mať najviac ${MAX_PHOTOS} fotiek.`);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Súbor sa nepodarilo prijať — skús menší obrázok.");
  }
  const processed = await processPhoto(form.get("file"));
  const photo = await addWorkPhoto(id, processed);
  await logActivity(ctx.userId, "photo-add", "work", id, work.name);
  revalidatePublic();
  return NextResponse.json({ photo }, { status: 201 });
});

export const PATCH = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const body = await readJson(req);
  const order = body?.order;
  if (!Array.isArray(order) || order.length > MAX_PHOTOS || !order.every((x) => Number.isInteger(x) && x > 0)) {
    return fail(400, "Neplatné poradie.");
  }
  await reorderWorkPhotos(id, order as number[]);
  await logActivity(ctx.userId, "update", "work", id, "poradie fotiek");
  revalidatePublic();
  return NextResponse.json({ ok: true });
});
