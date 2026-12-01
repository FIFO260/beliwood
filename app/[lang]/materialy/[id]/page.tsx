import { getDictionary } from "@/lib/i18n";
import { getWoodProducts } from "@/lib/db";
import WoodDetailClient from "./WoodDetailClient";
import { notFound } from "next/navigation";

// Prepisuje `dynamicParams = false` z app/[lang]/layout.tsx: ID dreva nie sú
// vopred známe (generateStaticParams tu nie je), takže ich musíme povoliť
// renderovať na požiadanie. Neexistujúce ID rieši notFound() nižšie.
export const dynamicParams = true;
import { langOrNotFound } from "@/lib/lang";
import { publicWoodList } from "@/lib/publicData";
import { withSpeciesSamples } from "@/lib/devSamples";

export default async function WoodDetailPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [allWood, dict] = await Promise.all([getWoodProducts(), getDictionary(lang)]);
  // Bez ceny/SKU/skladu: props klientskeho komponentu sa zapisujú do HTML,
  // takže by tam ceny ostali, aj keď sa nevykreslia (pozri lib/publicData.ts).
  // + ukážkové vzorky dreva LEN v `next dev` (lib/devSamples.ts)
  const woodProducts = withSpeciesSamples(publicWoodList(allWood));
  // Number() namiesto parseInt() — dôvod je v products/[id]/page.tsx.
  const wood = woodProducts.find((w) => w.id === Number(id));
  // Neexistujúce drevo → 404, nie prázdna stránka so stavom 200.
  if (!wood) notFound();
  const related = woodProducts
    .filter((w) => w.id !== wood.id && w.species === wood.species)
    .slice(0, 3);

  return (
    <WoodDetailClient
      wood={wood}
      related={related}
      t={dict.wood}
      detailT={dict.detail}
      navWood={dict.nav.wood}
      labels={{ species: dict.labels.species, states: dict.labels.states, surfaces: dict.labels.surfaces }}
      lang={lang}
    />
  );
}
