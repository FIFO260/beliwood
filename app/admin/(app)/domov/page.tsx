// app/admin/(app)/domov/page.tsx — nastavenia domovskej stránky
import { eq, and, asc, inArray } from "drizzle-orm";
import t from "@/dictionaries/admin.sk.json";
import { db } from "@/lib/db/index";
import { homepageSettingsTable, workPhotosTable, worksTable } from "@/lib/db/schema";
import { normalizeHomeContent } from "@/lib/admin/validate";
import HomeSettings, { type PickWork } from "@/components/admin/HomeSettings";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Domov — BeliWood admin" };

async function load() {
  const [row] = await db.select({ content: homepageSettingsTable.content }).from(homepageSettingsTable).where(eq(homepageSettingsTable.id, 1));
  const works = await db.select({ id: worksTable.id, name: worksTable.nameSk }).from(worksTable).where(and(eq(worksTable.status, "published")));
  // VŠETKY fotky zverejnených diel (nie len hlavné): pre každú tému sa
  // v hero dá zvoliť ľubovoľná fotka diela (2026-12-08)
  const photos = works.length
    ? await db
        .select({ id: workPhotosTable.id, workId: workPhotosTable.workId, url: workPhotosTable.url, cutout: workPhotosTable.cutoutUrl })
        .from(workPhotosTable)
        .where(inArray(workPhotosTable.workId, works.map((w) => w.id)))
        .orderBy(asc(workPhotosTable.workId), asc(workPhotosTable.sortOrder))
    : [];
  const pick: PickWork[] = works.map((w) => {
    const own = photos.filter((p) => p.workId === w.id);
    return {
      ...w,
      cover: own[0]?.url ?? null,
      photos: own.map((p) => ({ id: p.id, url: p.url, hasCutout: !!p.cutout })),
    };
  });
  // staršie uložené nastavenia nemajú heroPhotos → doplní null
  return { content: normalizeHomeContent(row?.content), works: pick };
}

export default async function AdminHomePage() {
  let data: Awaited<ReturnType<typeof load>>;
  try {
    data = await load();
  } catch (e) {
    console.error("[admin] domov:", e instanceof Error ? e.message : e);
    return <Notice kind="error">{t.works.dbNotReady}</Notice>;
  }
  return <HomeSettings initial={data.content} works={data.works} />;
}
