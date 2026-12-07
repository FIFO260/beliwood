// ============================================================
// components/home/materials/MaterialScene.tsx — PROTOTYP scény materiálov
// ============================================================
// Náhrada pásu druhov dreva (SpeciesMarquee), Filip 2026-12-07:
// „bežiaci pás textu má dnes každá AI stránka". Tri varianty vedľa seba
// na porovnanie v prehliadači — LEN v `next dev` cez ?species=a|b|c
// (app/[lang]/page.tsx). V produkcii sa parameter ignoruje a ostáva
// pôvodný pás, kým Filip nevyberie variant (potom DESIGN.md).
// ============================================================

import GrainWords from "./GrainWords";
import VeneerFan from "./VeneerFan";
import GrowthRings from "./GrowthRings";
import type { MaterialItem, MaterialLabels } from "./types";

export type MaterialVariant = "a" | "b" | "c";

export default function MaterialScene({
  variant,
  items,
  labels,
}: {
  variant: MaterialVariant;
  items: MaterialItem[];
  labels: MaterialLabels;
}) {
  if (!items.length) return null;
  if (variant === "a") return <GrainWords items={items} labels={labels} />;
  if (variant === "b") return <VeneerFan items={items} labels={labels} />;
  return <GrowthRings items={items} labels={labels} />;
}
