// ============================================================
// app/admin/(app)/diela/[id]/page.tsx — editor diela
// ============================================================
// ID z adresy sa overí (len kladné celé číslo), dielo a zoznam
// materiálov (pre výber dreva) sa načítajú na serveri.
// ============================================================

import { notFound } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { getWork, listMaterials } from "@/lib/admin/repo";
import { parseIdParam } from "@/lib/admin/http";
import WorkEditor from "@/components/admin/WorkEditor";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Dielo — BeliWood admin" };

export default async function AdminWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseIdParam((await params).id);
  if (!id) notFound();
  let data: [Awaited<ReturnType<typeof getWork>>, Awaited<ReturnType<typeof listMaterials>>];
  try {
    data = await Promise.all([getWork(id), listMaterials()]);
  } catch (e) {
    console.error("[admin] dielo:", e instanceof Error ? e.message : e);
    return <Notice kind="error">{t.works.dbNotReady}</Notice>;
  }
  const [work, materials] = data;
  if (!work) notFound();
  return <WorkEditor key={work.id} initial={work} materials={materials.map((m) => ({ key: m.key, name: m.name }))} />;
}
