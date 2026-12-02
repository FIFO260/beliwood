// ============================================================
// DELETE /api/admin/works/[id]/photos/[photoId] — zmazať fotku
// ============================================================
// Najprv záznam v DB (prečíslovanie, tón, prípadne späť do konceptu,
// ak to bola posledná fotka), potom súbor v úložisku.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { deleteWorkPhoto, workExists } from "@/lib/admin/repo";
import { fail, parseIdParam } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

export const DELETE = adminRoute<{ id: string; photoId: string }>(async (_req, ctx, p) => {
  const id = parseIdParam(p.id);
  const photoId = parseIdParam(p.photoId);
  if (!id || !photoId) return fail(400, "Neplatné ID.");
  const work = await workExists(id);
  if (!work) return fail(404, "Dielo neexistuje.");
  const url = await deleteWorkPhoto(id, photoId);
  await deleteFiles([url]);
  await logActivity(ctx.userId, "photo-delete", "work", id, work.name);
  revalidatePublic();
  return NextResponse.json({ ok: true });
});
