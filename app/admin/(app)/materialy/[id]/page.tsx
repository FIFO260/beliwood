// app/admin/(app)/materialy/[id]/page.tsx — editor materiálu
import { notFound } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { getMaterial } from "@/lib/admin/repo";
import { parseIdParam } from "@/lib/admin/http";
import MaterialEditor from "@/components/admin/MaterialEditor";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Materiál — BeliWood admin" };

export default async function AdminMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseIdParam((await params).id);
  if (!id) notFound();
  let material: Awaited<ReturnType<typeof getMaterial>>;
  try {
    material = await getMaterial(id);
  } catch (e) {
    console.error("[admin] materiál:", e instanceof Error ? e.message : e);
    return <Notice kind="error">{t.works.dbNotReady}</Notice>;
  }
  if (!material) notFound();
  return <MaterialEditor key={material.id} initial={material} />;
}
