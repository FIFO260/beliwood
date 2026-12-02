// app/admin/(app)/domov/page.tsx — nastavenia domovskej stránky
import { eq, and, asc, inArray } from "drizzle-orm";
import t from "@/dictionaries/admin.sk.json";
import { db } from "@/lib/db/index";
import { homepageSettingsTable, workPhotosTable, worksTable } from "@/lib/db/schema";
import { EMPTY_CONTENT } from "@/lib/admin/validate";
import HomeSettings, { type PickWork } from "@/components/admin/HomeSettings";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Domov — BeliWood admin" };

async function load() {
  const [row] = await db.select({ content: homepageSettingsTable.content }).from(homepageSettingsTable).where(eq(homepageSettingsTable.id, 1));
  const works = await db.select({ id: worksTable.id, name: worksTable.nameSk }).from(worksTable).where(and(eq(worksTable.status, "published")));
  const photos = works.length
    ? await db
        .select({ workId: workPhotosTable.workId, url: workPhotosTable.url })
        .from(workPhotosTable)
        .where(and(inArray(workPhotosTable.workId, works.map((w) => w.id)), eq(workPhotosTable.sortOrder, 0)))
        .orderBy(asc(workPhotosTable.workId))
    : [];
  const pick: PickWork[] = works.map((w) => ({ ...w, cover: photos.find((p) => p.workId === w.id)?.url ?? null }));
  return { content: row?.content ?? EMPTY_CONTENT, works: pick };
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
