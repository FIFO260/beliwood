// ============================================================
// components/home/materials/items.ts — dáta pre scénu letokruhov (SERVER)
// ============================================================
// Zo zoznamu druhov (lib/species.ts) vyberie:
//  - SKUTOČNÉ druhy s vlastnou fotkou z tabuľky materials (dnes len
//    Dub bahenný),
//  - pri ?count=3 doplní ukážkové druhy (len `next dev`, súbory
//    v public/dev-ukazky/, štítok [ukážka]) — aby bolo vidieť, ako sa
//    scéna správa, keď druhov pribudne.
// Fotka ide cez /_next/image (zmenšená, z vlastného pôvodu — nie priamo
// z Blobu); pomer strán z DB, pri ukážke zo súboru (sharp).
// ============================================================

import "server-only";
import path from "node:path";
import { getImageProps } from "next/image";
import type { Species } from "@/lib/species";
import type { Locale } from "@/lib/i18n-config";
import { DEV_SAMPLES } from "@/lib/devSamples";
import type { MaterialItem } from "./types";

/**
 * DOČASNE (prototyp 2026-12-07): ručne nastavený výrez na kresbu pre konkrétnu fotku.
 * Skutočné fotky materiálov sú celé kmene na dvore (vrecia, skriňa,
 * kriedové značky), nie detail kresby — scéna potrebuje plochu dreva.
 * Materiály zatiaľ nemajú ohnisko ani priblíženie (diela áno, fáza 4b);
 * ako to vyriešiť natrvalo, rozhodne Filip (detailné fotky od Mateja,
 * alebo ohnisko + priblíženie v admine). Kľúč = názov súboru.
 */
const PROTOTYPE_CROPS: Record<string, { x: number; y: number; zoom: number }> = {
  "1795789091442-fo8mjj7rrwc.jpg": { x: 0.55, y: 0.69, zoom: 2.2 }, // dub bahenný: rez kmeňa
};
const cropFor = (url: string) => PROTOTYPE_CROPS[url.split("/").pop() ?? ""] ?? { x: 0.5, y: 0.5, zoom: 1 };

async function ratioOf(s: Species): Promise<number> {
  if (s.imgSize?.width) return s.imgSize.height / s.imgSize.width;
  if (DEV_SAMPLES && s.img?.startsWith("/")) {
    const sharp = (await import("sharp")).default;
    const meta = await sharp(path.join(process.cwd(), "public", s.img)).metadata();
    if (meta.width && meta.height) return meta.height / meta.width;
  }
  return 4 / 3;
}

export async function materialSceneItems(
  list: Species[],
  lang: Locale,
  dictSpecies: Record<string, { character?: string }>,
  count: number,
): Promise<MaterialItem[]> {
  const real = list.filter((s) => !s.sample && s.img);
  const samples = DEV_SAMPLES ? list.filter((s) => s.sample && s.img) : [];
  const chosen = count > real.length ? [...real, ...samples.slice(0, count - real.length)] : real;
  return Promise.all(
    chosen.map(async (s) => {
      const ratio = await ratioOf(s);
      const width = 1600;
      const { props } = getImageProps({ src: s.img!, alt: "", width, height: Math.round(width * ratio), quality: 75 });
      return {
        key: s.key,
        name: s.name,
        character: s.character ?? dictSpecies[s.key]?.character ?? "",
        href: `/${lang}/materialy/${s.key}`,
        grain: props.src,
        sample: s.sample,
        ratio,
        crop: cropFor(s.img!),
      };
    }),
  );
}
