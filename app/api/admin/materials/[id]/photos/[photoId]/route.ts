// DELETE /api/admin/materials/[id]/photos/[photoId] — zmazať fotku
// (najprv DB, potom súbor v úložisku)
import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { deleteMaterialPhoto, materialExists } from "@/lib/admin/repo";
import { fail, parseIdParam } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

export const DELETE = adminRoute<{ id: string; photoId: string }>(async (_req, ctx, p) => {
  const id = parseIdParam(p.id);
  const photoId = parseIdParam(p.photoId);
  if (!id || !photoId) return fail(400, "Neplatné ID.");
  const m = await materialExists(id);
  if (!m) return fail(404, "Materiál neexistuje.");
  await deleteFiles([await deleteMaterialPhoto(id, photoId)]);
  await logActivity(ctx.userId, "photo-delete", "material", id, m.name);
  revalidatePublic();
  return NextResponse.json({ ok: true });
});
