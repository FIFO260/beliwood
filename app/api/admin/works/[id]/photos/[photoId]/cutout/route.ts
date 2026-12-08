// ============================================================
// /api/admin/works/[id]/photos/[photoId]/cutout — výrez fotky pre hero
// ============================================================
//   POST   — nahrať výrez (PNG/WebP s priehľadným pozadím)
//   PATCH  — poloha a veľkosť { x, y, scale } v % fotky
//   DELETE — odstrániť výrez
//
// Od 2026-12-08 má výrez KAŽDÁ FOTKA zvlášť (predtým jeden na dielo):
// hero ukáže v každej téme (Pôvodná / Tmavá / Svetlá) fotku zvolenú
// v admine → Domov, s jej výrezom.
//
// Poradie ako všade v admine: prihlásenie (adminRoute) → validácia →
// DB (fotka MUSÍ patriť dielu z adresy, lib/admin/repo.ts) → upratanie
// starého súboru → záznam v histórii → obnovenie verejných stránok.
// Starý výrez sa zmaže až PO uložení nového (pri chybe nič nestratíme).
//
// Výrez z mobilu: Samsung Galéria — podržať predmet → Uložiť ako
// obrázok. Server overí priehľadnosť (lib/admin/image.ts processCutout).
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { patchPhotoCutout, setPhotoCutout, workExists } from "@/lib/admin/repo";
import { processCutout } from "@/lib/admin/image";
import { fail, parseIdParam, readJson } from "@/lib/admin/http";
import { validateCutoutPos } from "@/lib/admin/validate";
import { logActivity } from "@/lib/admin/activity";

type P = { id: string; photoId: string };

/** Spoločné: platné ID z adresy + existujúce dielo. */
async function target(p: P) {
  const id = parseIdParam(p.id);
  const photoId = parseIdParam(p.photoId);
  if (!id || !photoId) return { ok: false, res: fail(400, "Neplatné ID.") } as const;
  const work = await workExists(id);
  if (!work) return { ok: false, res: fail(404, "Dielo neexistuje.") } as const;
  return { ok: true, id, photoId, work } as const;
}

export const POST = adminRoute<P>(async (req, ctx, p) => {
  const t = await target(p);
  if (!t.ok) return t.res;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Súbor sa nepodarilo prijať — skús menší obrázok.");
  }
  const cut = await processCutout(form.get("file"));
  let saved: Awaited<ReturnType<typeof setPhotoCutout>>;
  try {
    saved = await setPhotoCutout(t.id, t.photoId, cut);
  } catch (e) {
    // fotka nepatrí dielu / neexistuje → práve nahraný súbor by ostal
    // v úložisku bez odkazu; zmažeme ho a chybu pošleme ďalej
    await deleteFiles([cut.url]);
    throw e;
  }
  await deleteFiles([saved.old]);
  await logActivity(ctx.userId, "update", "work", t.id, `${t.work.name} — výrez fotky`);
  revalidatePublic();
  return NextResponse.json({ cutout: saved.cutout }, { status: 201 });
});

export const PATCH = adminRoute<P>(async (req, ctx, p) => {
  const t = await target(p);
  if (!t.ok) return t.res;
  const body = await readJson(req);
  if (!body) return fail(400, "Neplatné dáta.");
  const v = validateCutoutPos(body.cutout);
  if (!v.ok) return fail(400, v.error);
  const r = await patchPhotoCutout(t.id, t.photoId, v.value);
  await deleteFiles(r.deleteUrls);
  await logActivity(ctx.userId, "update", "work", t.id, `${t.work.name} — výrez fotky`);
  revalidatePublic();
  return NextResponse.json({ cutout: r.cutout });
});

export const DELETE = adminRoute<P>(async (_req, ctx, p) => {
  const t = await target(p);
  if (!t.ok) return t.res;
  const r = await patchPhotoCutout(t.id, t.photoId, null);
  await deleteFiles(r.deleteUrls);
  await logActivity(ctx.userId, "update", "work", t.id, `${t.work.name} — výrez odstránený`);
  revalidatePublic();
  return NextResponse.json({ cutout: null });
});
