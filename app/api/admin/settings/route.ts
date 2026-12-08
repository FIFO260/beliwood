// ============================================================
// /api/admin/settings — obsah domovskej stránky (GET / PUT)
// ============================================================
// Filip 2026-12-02: dielo v hero, „Vybrané práce" (max 5, v poradí),
// úvodný odsek a texty „O mne" (SK povinné, ostatné jazyky voliteľné),
// portrét (zobrazí sa LEN po potvrdení súhlasu, lib/author.ts).
// Celý objekt sa OVERÍ (review 2026-11-29 #5 — predtým sa ukladalo
// čokoľvek); diela musia existovať a byť zverejnené.
// 2026-12-08: fotka hero pre každú tému (heroPhotos) — fotka musí
// existovať a patriť zverejnenému dielu.
// Starý portrét sa po výmene zmaže z úložiska.
// ============================================================

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { homepageSettingsTable, type HomeContent } from "@/lib/db/schema";
import { adminRoute, deleteFiles, revalidatePublic } from "@/lib/admin/route";
import { publishedPhotoIds, publishedWorkIds } from "@/lib/admin/repo";
import { normalizeHomeContent, validateHomeContent } from "@/lib/admin/validate";
import { fail, readJson } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";
import { isOwnUpload } from "@/lib/uploads";

async function current(): Promise<HomeContent> {
  const [row] = await db.select({ content: homepageSettingsTable.content }).from(homepageSettingsTable).where(eq(homepageSettingsTable.id, 1));
  // staršie uložené nastavenia nemajú heroPhotos → doplní null
  return normalizeHomeContent(row?.content);
}

export const GET = adminRoute(async () => NextResponse.json({ content: await current() }));

export const PUT = adminRoute(async (req, ctx) => {
  const body = await readJson(req, 64 * 1024);
  if (!body) return fail(400, "Neplatné dáta.");
  const v = validateHomeContent(body, isOwnUpload);
  if (!v.ok) return fail(400, v.error);
  const c = v.value;
  const wanted = [...(c.heroWorkId ? [c.heroWorkId] : []), ...c.selectedWorkIds];
  const published = await publishedWorkIds(wanted);
  if (wanted.some((id) => !published.has(id))) return fail(400, "Vybrať sa dajú len zverejnené diela.");
  const photoIds = Object.values(c.heroPhotos).filter((id): id is number => id !== null);
  const okPhotos = await publishedPhotoIds(photoIds);
  if (photoIds.some((id) => !okPhotos.has(id))) return fail(400, "Do hero sa dá dať len fotka zverejneného diela.");

  const before = await current();
  const [exists] = await db.select({ id: homepageSettingsTable.id }).from(homepageSettingsTable).where(eq(homepageSettingsTable.id, 1));
  if (exists) {
    await db.update(homepageSettingsTable).set({ content: c }).where(eq(homepageSettingsTable.id, 1));
  } else {
    // riadok id=1 by mal existovať; keby nie, založíme ho s prázdnymi starými stĺpcami
    await db.insert(homepageSettingsTable).values({
      id: 1,
      featuredWoodIds: [],
      showcaseProductIds: [],
      stats: [],
      about: { badge: "", title: "", p1: "", p2: "", link: "", img: "" },
      content: c,
    });
  }
  if (before.portraitUrl && before.portraitUrl !== c.portraitUrl) await deleteFiles([before.portraitUrl]);
  await logActivity(ctx.userId, "update", "settings", 1, "Domovská stránka");
  revalidatePublic();
  return NextResponse.json({ content: c });
});
