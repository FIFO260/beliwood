// ============================================================
// /api/admin/works/[id]/photos/[photoId]
//   PATCH  — rámovanie fotky (Auto / Výrez / Celá fotka + ohnisko), fáza 4b
//   DELETE — zmazať fotku
// ============================================================
// PATCH: auth (adminRoute) → validácia (validatePhotoFraming) → DB
// (fotka musí patriť dielu) → log + obnovenie verejných stránok.
// Súbory sa nemenia, preto žiadne upratovanie.
//
// Najprv záznam v DB (prečíslovanie, tón, prípadne späť do konceptu,
// ak to bola posledná fotka), potom súbor v úložisku.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { deleteWorkPhoto, setWorkPhotoFraming, workExists } from "@/lib/admin/repo";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { validatePhotoFraming } from "@/lib/admin/validate";
import { logActivity } from "@/lib/admin/activity";

export const PATCH = adminRoute<{ id: string; photoId: string }>(async (req, ctx, p) => {
  const id = parseIdParam(p.id);
  const photoId = parseIdParam(p.photoId);
  if (!id || !photoId) return fail(400, "Neplatné ID.");
  const v = validatePhotoFraming(await readJson(req));
  if (!v.ok) return fail(400, v.error);
  const work = await workExists(id);
  if (!work) return fail(404, "Dielo neexistuje.");
  const photo = await setWorkPhotoFraming(id, photoId, v.value);
  await logActivity(ctx.userId, "update", "work", id, "rámovanie fotky");
  revalidatePublic();
  return NextResponse.json({ photo });
});

export const DELETE = adminRoute<{ id: string; photoId: string }>(async (_req, ctx, p) => {
  const id = parseIdParam(p.id);
  const photoId = parseIdParam(p.photoId);
  if (!id || !photoId) return fail(400, "Neplatné ID.");
  const work = await workExists(id);
  if (!work) return fail(404, "Dielo neexistuje.");
  // fotka aj jej výrez pre hero (ak ho mala)
  const urls = await deleteWorkPhoto(id, photoId);
  await deleteFiles(urls);
  await logActivity(ctx.userId, "photo-delete", "work", id, work.name);
  revalidatePublic();
  return NextResponse.json({ ok: true });
});
