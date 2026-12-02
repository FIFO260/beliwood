// ============================================================
// /api/admin/materials/[id]/photos — fotky kresby dreva
// ============================================================
// POST: jedna fotka (pole „file"), spracovanie ako pri dielach.
// PATCH: { order: [id, …] } — nové poradie; prvá = vzorka v mriežke.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, revalidatePublic } from "@/lib/admin/route";
import { MAX_PHOTOS, addMaterialPhoto, materialExists, materialPhotoCount, reorderMaterialPhotos } from "@/lib/admin/repo";
import { processPhoto } from "@/lib/admin/image";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

type P = { id: string };

export const POST = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const m = await materialExists(id);
  if (!m) return fail(404, "Materiál neexistuje.");
  if ((await materialPhotoCount(id)) >= MAX_PHOTOS) return fail(400, `Najviac ${MAX_PHOTOS} fotiek.`);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Súbor sa nepodarilo prijať — skús menší obrázok.");
  }
  const photo = await addMaterialPhoto(id, await processPhoto(form.get("file")));
  await logActivity(ctx.userId, "photo-add", "material", id, m.name);
  revalidatePublic();
  return NextResponse.json({ photo }, { status: 201 });
});

export const PATCH = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const order = (await readJson(req))?.order;
  if (!Array.isArray(order) || order.length > MAX_PHOTOS || !order.every((x) => Number.isInteger(x) && x > 0)) {
    return fail(400, "Neplatné poradie.");
  }
  await reorderMaterialPhotos(id, order as number[]);
  await logActivity(ctx.userId, "update", "material", id, "poradie fotiek");
  revalidatePublic();
  return NextResponse.json({ ok: true });
});
