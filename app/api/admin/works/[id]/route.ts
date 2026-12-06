// ============================================================
// /api/admin/works/[id] — jedno dielo: načítať, upraviť, zmazať
// ============================================================
// PATCH: čiastočná úprava (len polia, ktoré prišli) — texty, skupina,
//        drevo, rok, rozmery, tón (z palety / Reset), poloha výrezu,
//        stav (koncept / zverejniť / archív).
// DELETE: natrvalo, LEN z archívu; zmaže aj súbory fotiek a výrezu.
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { deleteWork, getWork, updateWork } from "@/lib/admin/repo";
import { validateWorkPatch } from "@/lib/admin/validate";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { logActivity, type Action } from "@/lib/admin/activity";

type P = { id: string };

export const GET = adminRoute<P>(async (_req, _ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const work = await getWork(id);
  return work ? NextResponse.json({ work }) : fail(404, "Dielo neexistuje.");
});

export const PATCH = adminRoute<P>(async (req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const body = await readJson(req);
  if (!body) return fail(400, "Neplatné dáta.");
  const v = validateWorkPatch(body);
  if (!v.ok) return fail(400, v.error);

  const { deleteUrls } = await updateWork(id, v.value);
  await deleteFiles(deleteUrls);
  const work = await getWork(id);
  const action: Action =
    v.value.status === "published" ? "publish" : v.value.status === "archived" ? "archive" : v.value.status === "draft" ? "unpublish" : "update";
  await logActivity(ctx.userId, action, "work", id, work?.name?.sk);
  revalidatePublic();
  return NextResponse.json({ work });
});

export const DELETE = adminRoute<P>(async (_req, ctx, { id: raw }) => {
  const id = parseIdParam(raw);
  if (!id) return fail(400, "Neplatné ID.");
  const { name, deleteUrls } = await deleteWork(id);
  await deleteFiles(deleteUrls);
  await logActivity(ctx.userId, "delete", "work", id, name);
  revalidatePublic();
  return NextResponse.json({ ok: true, deletedFiles: deleteUrls.length });
});
