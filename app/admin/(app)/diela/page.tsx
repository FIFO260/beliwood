// ============================================================
// app/admin/(app)/diela/page.tsx — zoznam diel
// ============================================================
// Dáta sa načítajú na serveri (repo), prihlásenie už overil layout.
// Kým nie je spustená migrácia (tabuľka works neexistuje), ukáže sa
// pokojná poznámka namiesto chyby.
// ============================================================

import t from "@/dictionaries/admin.sk.json";
import { listWorks } from "@/lib/admin/repo";
import WorksList from "@/components/admin/WorksList";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Diela — BeliWood admin" };

export default async function AdminWorksPage() {
  let works: Awaited<ReturnType<typeof listWorks>>;
  try {
    works = await listWorks();
  } catch (e) {
    console.error("[admin] zoznam diel:", e instanceof Error ? e.message : e);
    return <Notice kind="error">{t.works.dbNotReady}</Notice>;
  }
  return <WorksList works={works} />;
}
