// ============================================================
// components/home/materials/types.ts — dáta pre prototyp scény materiálov
// ============================================================

/** Jeden druh dreva pre scénu (z tabuľky materials; v dev aj ukážky). */
export interface MaterialItem {
  key: string;
  /** názov v jazyku stránky */
  name: string;
  /** [charakter] — prázdne = nezobrazí sa */
  character: string;
  /** odkaz na /<jazyk>/materialy/<kľúč> */
  href: string;
  /** zmenšená fotka kresby cez /_next/image (vlastný pôvod, nie Blob priamo) */
  grain: string;
  /** ukážková fotka len pre vývoj → štítok [ukážka] */
  sample: boolean;
  /** pomer výška / šírka fotky (na „cover" po písmenách vo variante A) */
  ratio: number;
  /** výrez kresby: stred (0–1 šírky / výšky fotky) a priblíženie (1 = celá) */
  crop: { x: number; y: number; zoom: number };
}

export interface MaterialLabels {
  /** „Materiály" — nadpis scény (odkaz na /materialy) */
  section: string;
  /** „ukážka" */
  sample: string;
  /** /<jazyk>/materialy */
  overviewHref: string;
}
