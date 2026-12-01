import { getDictionary } from "@/lib/i18n";
import { getWoodProducts } from "@/lib/db";
import DrevoClient from "./DrevoClient";
import { langOrNotFound } from "@/lib/lang";
import { publicWoodList } from "@/lib/publicData";
import { withSpeciesSamples } from "@/lib/devSamples";

export default async function DrevoPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [allWood, dict] = await Promise.all([getWoodProducts(), getDictionary(lang)]);
  // Bez ceny/SKU/skladu: props klientskeho komponentu sa zapisujú do HTML,
  // takže by tam ceny ostali, aj keď sa nevykreslia (pozri lib/publicData.ts).
  // + ukážkové vzorky dreva LEN v `next dev` (lib/devSamples.ts)
  const woodProducts = withSpeciesSamples(publicWoodList(allWood));
  return (
    <DrevoClient
      woodProducts={woodProducts}
      t={dict.wood}
      labels={{
        species: dict.labels.species,
        states: dict.labels.states,
        surfaces: dict.labels.surfaces,
        view: dict.labels.view,
        viewDetail: dict.labels.viewDetail,
      }}
      lang={lang}
    />
  );
}
