// ============================================================
// components/home/materials/types.ts — dáta pre scénu letokruhov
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
  /** ukážkový druh len pre vývoj → štítok [ukážka] */
  sample: boolean;
}

export interface MaterialLabels {
  /** „Materiály" — nadpis scény (odkaz na /materialy) */
  section: string;
  /** „ukážka" */
  sample: string;
  /** /<jazyk>/materialy */
  overviewHref: string;
}
