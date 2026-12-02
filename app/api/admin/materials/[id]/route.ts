// ============================================================
// /api/admin/materials/[id] — načítať, upraviť, zmazať (len z archívu)
// ============================================================
// Materiál nemá cenu, rozmery, vlhkosť ani sklad (SPEC §7, §14).
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { deleteMaterial, getMaterial, updateMaterial } from "@/lib/admin/repo";
import { validateMaterialPatch } from "@/lib/admin/validate";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { logActivity, type Action } from "@/lib/admin/activity";

type P = { id: string };

export const GET = adminRoute<P>(async (_req, _ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const material = await getMaterial(id);
  return material ? NextResponse.json({ material }) : fail(404, "Materiál neexistuje.");
});

export const PATCH = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const body = await readJson(req);
  if (!body) return fail(400, "Neplatné dáta.");
  const v = validateMaterialPatch(body);
  if (!v.ok) return fail(400, v.error);
  await updateMaterial(id, v.value);
  const material = await getMaterial(id);
  const action: Action =
    v.value.status === "published" ? "publish" : v.value.status === "archived" ? "archive" : v.value.status === "draft" ? "unpublish" : "update";
  await logActivity(ctx.userId, action, "material", id, material?.name.sk);
  revalidatePublic();
  return NextResponse.json({ material });
});

export const DELETE = adminRoute<P>(async (_req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const { name, deleteUrls } = await deleteMaterial(id);
  await deleteFiles(deleteUrls);
  await logActivity(ctx.userId, "delete", "material", id, name);
  revalidatePublic();
  return NextResponse.json({ ok: true, deletedFiles: deleteUrls.length });
});
