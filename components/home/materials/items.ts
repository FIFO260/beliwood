// ============================================================
// components/home/materials/items.ts — dáta pre scénu letokruhov (SERVER)
// ============================================================
// Zo zoznamu druhov (lib/species.ts) vyberie:
//  - SKUTOČNÉ zverejnené druhy z tabuľky materials (dnes Dub bahenný) —
//    aj keď v `next dev` dostali ukážkovú fotku (tá sa tu nepoužíva),
//  - pri ?count=3 doplní druhy doplnené v dev zo slovníka, ktoré majú
//    ukážkovú fotku (štítok [ukážka]) — aby bolo vidieť, ako scéna rastie.
// Druhy doplnené zo slovníka bez ?count=3 sa NEUKAZUJÚ (nie sú skutočné).
// V strede scény je od 2026-12-07 logo BeliWood (Filip), nie fotka
// kresby → fotky druhov tu netreba (ani ručný výrez, ktorý tu bol
// v prototype).
// ============================================================

import "server-only";
import type { Species } from "@/lib/species";
import type { Locale } from "@/lib/i18n-config";
import { DEV_SAMPLES } from "@/lib/devSamples";
import type { MaterialItem } from "./types";

export function materialSceneItems(
  list: Species[],
  lang: Locale,
  dictSpecies: Record<string, { character?: string }>,
  count: number,
): MaterialItem[] {
  const real = list.filter((s) => !s.devFiller);
  const samples = DEV_SAMPLES ? list.filter((s) => s.devFiller && s.sample) : [];
  const chosen = count > real.length ? [...real, ...samples.slice(0, count - real.length)] : real;
  return chosen.map((s) => ({
    key: s.key,
    name: s.name,
    character: s.character ?? dictSpecies[s.key]?.character ?? "",
    href: `/${lang}/materialy/${s.key}`,
    sample: s.sample,
  }));
}
