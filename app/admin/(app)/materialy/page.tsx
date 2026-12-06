// app/admin/(app)/materialy/page.tsx — zoznam materiálov (druhov dreva)
import t from "@/dictionaries/admin.sk.json";
import { listMaterials } from "@/lib/admin/repo";
import MaterialsList from "@/components/admin/MaterialsList";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Materiály — BeliWood admin" };

export default async function AdminMaterialsPage() {
  // dáta v try/catch, JSX až mimo neho (chyby vykresľovania rieši error boundary)
  let materials: Awaited<ReturnType<typeof listMaterials>>;
  try {
    materials = await listMaterials();
  } catch (e) {
    console.error("[admin] materiály:", e instanceof Error ? e.message : e);
    return <Notice kind="error">{t.works.dbNotReady}</Notice>;
  }
  return <MaterialsList materials={materials} />;
}
