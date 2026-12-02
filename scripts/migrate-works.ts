// ============================================================
// scripts/migrate-works.ts — presun starých dát do nových tabuliek
// (npm run db:migrate-works            → SKÚŠOBNÝ beh, nič nezapíše)
// (npm run db:migrate-works -- --yes   → zápis, po potvrdení Filipa)
// ============================================================
// ČO PRESUNIE (docs/plans/faza-4.md, krok 7):
//  - products (napr. 2 drevené perá)  → works (+ work_photos)
//  - portfolio_items                  → works (+ work_photos)
//  - wood_products (kusy z katalógu)  → materials (jeden riadok na DRUH)
//                                       + material_photos
// ČO NEPRESUNIE: cenu, SKU, sklad, rozmery dosiek, vlhkosť (web nič
// nepredáva — SPEC §14) ani popisy katalógových kusov (môžu obsahovať
// obchodné texty; skúšobný beh ich vypíše, Filip rozhodne).
//
// BEZPEČNOSŤ (Filip 2026-12-02):
//  - beží LEN na Neon dev vetve, po potvrdenej zálohe; ukáže odtlačok
//    databázy (ako db:which),
//  - bez --yes len vypíše plán,
//  - dá sa spustiť znova: čo už bolo presunuté (podľa legacy_source /
//    legacy_id, kľúča materiálu), preskočí,
//  - staré tabuľky NEMENÍ ani nemaže.
// Fotky: použije sa TÁ ISTÁ adresa súboru (nič sa nekopíruje ani
// nemaže); len sa z nej vypočíta rozmer a paleta tónu.
// ============================================================

import { createHash } from "node:crypto";
import postgres from "postgres";
import sharp from "sharp";
import { photoPalette } from "../lib/photoColor";
import { toGroup, normalize } from "../lib/categories";
import { stripSales } from "../lib/salesPhrases";
import { guardDatabaseUrl } from "./_env";

const write = process.argv.includes("--yes");

// Predajné vety (Filip 2026-12-02: web nič nepredáva ani neponúka) sa pri
// kopírovaní ZAHODIA a vypíšu — produkcia tak dostane čistý text.
const removedLog: string[] = [];
function clean(label: string, text: string | null | undefined): string | null {
  const t = text?.trim();
  if (!t) return null;
  const { clean: out, removed } = stripSales(t);
  for (const r of removed) removedLog.push(`${label}: „${r}"`);
  return out || null;
}
const isPlaceholder = (img: string | null) => !img || img.startsWith("/placeholder/");

/** Rozmer a paleta z existujúcej fotky (vlastný Blob alebo public/). */
async function inspect(url: string) {
  const buf = url.startsWith("/")
    ? Buffer.from(await (await import("node:fs/promises")).readFile(`public${url}`))
    : Buffer.from(await (await fetch(url)).arrayBuffer());
  const meta = await sharp(buf).rotate().metadata();
  return { width: meta.width ?? 0, height: meta.height ?? 0, palette: await photoPalette(buf) };
}

async function main() {
  const url = guardDatabaseUrl();
  const fp = createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);
  console.log(`Databáza (odtlačok): ${fp}${write ? "" : "   — SKÚŠOBNÝ BEH, nič sa nezapíše"}\n`);

  const sql = postgres(url, { ssl: "require", max: 1 });
  try {
    const products = await sql`select id, name, category, img, description, material, dimensions from products order by id`;
    const items = await sql`select id, name, category, img, wood_species, year, description, featured from portfolio_items order by id`;
    const woods = await sql`select id, species, label, img, description from wood_products order by id`;
    const haveNew = (await sql`select to_regclass('public.works') is not null as ok`)[0].ok;
    if (write && !haveNew) throw new Error("Tabuľka works neexistuje — najprv npm run db:migrate (0001_admin).");

    // ── diela ──
    type Plan = { source: string; legacyId: number; name: string; group: string; wood: string | null; note: string | null; year: number | null; dims: string | null; desc: string | null; img: string | null };
    const plan: Plan[] = [
      ...products.map((p) => ({
        source: "products",
        legacyId: p.id,
        name: p.name,
        group: toGroup(p.category),
        wood: null,
        note: clean(`products#${p.id} materiál`, p.material),
        year: null,
        dims: p.dimensions?.trim() || null,
        desc: clean(`products#${p.id} popis`, p.description),
        img: isPlaceholder(p.img) ? null : p.img,
      })),
      ...items.map((i) => ({
        source: "portfolio_items",
        legacyId: i.id,
        name: i.name,
        group: toGroup(i.category),
        wood: i.wood_species ? normalize(i.wood_species) : null,
        note: null,
        year: i.year || null,
        dims: null,
        desc: clean(`portfolio_items#${i.id} popis`, i.description),
        img: isPlaceholder(i.img) ? null : i.img,
      })),
    ];
    console.log(`DIELA (${plan.length}):`);
    for (const w of plan) {
      console.log(`  ${w.source}#${w.legacyId} „${w.name}" → skupina ${w.group}, drevo ${w.wood ?? "—"}, materiál „${w.note ?? "—"}", rok ${w.year ?? "—"}, rozmery ${w.dims ?? "—"}, fotka ${w.img ? "áno" : "nie"}`);
    }

    // ── materiály (jeden na druh) ──
    const bySpecies = new Map<string, { name: string; ids: number[]; imgs: string[]; texts: string[] }>();
    for (const w of woods) {
      const key = normalize(String(w.species));
      const m = bySpecies.get(key) ?? { name: String(w.species), ids: [], imgs: [], texts: [] };
      m.ids.push(w.id);
      if (!isPlaceholder(w.img) && !m.imgs.includes(w.img)) m.imgs.push(w.img);
      const d = w.description?.trim();
      if (d && !m.texts.includes(d)) m.texts.push(d);
      bySpecies.set(key, m);
    }
    console.log(`\nMATERIÁLY (${bySpecies.size}):`);
    for (const [key, m] of bySpecies) {
      console.log(`  ${key} „${m.name}" ← wood_products ${m.ids.join(", ")}, fotiek ${m.imgs.length}`);
      // Filip 2026-12-02: popis druhu sa PREPÍŠE do textu materiálu, ale len
      // keď je jeden jediný (rovnaký na všetkých kusoch); inak ho nechá na ručné doplnenie
      if (m.texts.length === 1) m.texts[0] = clean(`wood_products ${m.ids.join("+")} popis`, m.texts[0]) ?? "";
      if (m.texts.length === 1) console.log(`     text materiálu ← „${m.texts[0].replace(/\n/g, " / ").slice(0, 110)}…"`);
      else if (m.texts.length > 1) console.log(`     (nepresúva sa) ${m.texts.length} rôznych popisov — doplniť ručne v admine`);
    }

    // čo sa pri kopírovaní odstránilo ako predajná veta
    console.log(`\nODSTRÁNENÉ PREDAJNÉ VETY (${removedLog.length}):`);
    for (const r of removedLog) console.log(`  ✂ ${r}`);
    if (!removedLog.length) console.log("  (žiadne)");

    if (!write) {
      console.log("\nSkúšobný beh hotový. Zápis: npm run db:migrate-works -- --yes");
      return;
    }

    // ── zápis (idempotentný) ──
    let createdWorks = 0, createdMats = 0;
    for (const w of plan) {
      const [dup] = await sql`select id from works where legacy_source = ${w.source} and legacy_id = ${w.legacyId}`;
      if (dup) continue;
      const status = w.img ? "published" : "draft"; // bez fotky nemôže byť verejné
      const [row] = await sql`
        insert into works (status, "group", name_sk, description_sk, wood, material_note, year, dimensions, legacy_source, legacy_id)
        values (${status}, ${w.group}, ${w.name}, ${w.desc}, ${w.wood}, ${w.note}, ${w.year}, ${w.dims}, ${w.source}, ${w.legacyId})
        returning id`;
      if (w.img) {
        const info = await inspect(w.img);
        await sql`insert into work_photos (work_id, url, width, height, palette, sort_order)
                  values (${row.id}, ${w.img}, ${info.width}, ${info.height}, ${sql.json(info.palette)}, 0)`;
        await sql`update works set tone = ${info.palette[0]} where id = ${row.id}`;
      }
      createdWorks++;
    }
    for (const [key, m] of bySpecies) {
      const [dup] = await sql`select id from materials where key = ${key}`;
      if (dup) continue;
      const [row] = await sql`
        insert into materials (key, status, name_sk, text_sk, legacy_ids)
        values (${key}, 'published', ${m.name}, ${m.texts.length === 1 && m.texts[0] ? m.texts[0] : null}, ${sql.json(m.ids)}) returning id`;
      for (const [i, img] of m.imgs.entries()) {
        const info = await inspect(img);
        await sql`insert into material_photos (material_id, url, width, height, palette, sort_order)
                  values (${row.id}, ${img}, ${info.width}, ${info.height}, ${sql.json(info.palette)}, ${i})`;
      }
      createdMats++;
    }
    console.log(`\nHotovo: nových diel ${createdWorks}, materiálov ${createdMats} (už presunuté sa preskočili).`);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
