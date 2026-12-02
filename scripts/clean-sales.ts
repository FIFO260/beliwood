// ============================================================
// scripts/clean-sales.ts — odstráni predajné vety z textov v DB
// (npm run db:clean-sales            → SKÚŠOBNÝ beh, nič nezapíše)
// (npm run db:clean-sales -- --yes   → zápis)
// ============================================================
// Web nič nepredáva ani neponúka (CLAUDE.md, SPEC §14). Staré popisy
// z obchodu mohli obsahovať vety typu „Možnosť dodať s náplňou…".
// Skript prejde texty diel (popis v 4 jazykoch, materiál) a materiálov
// (text v 4 jazykoch), zahodí vety s predajnou frázou
// (lib/salesPhrases.ts) a VYPÍŠE, čo odstránil a kde.
// Poistky: ukáže odtlačok databázy, bez --yes nič nezapíše, dá sa
// spustiť opakovane (čistý text sa už nemení).
// Používa sa na dev vetve aj po migrácii produkcie (admin pri ukladaní
// nič nefiltruje — Matej môže text upraviť sám).
// ============================================================

import { createHash } from "node:crypto";
import postgres from "postgres";
import { guardDatabaseUrl } from "./_env";
import { stripSales } from "../lib/salesPhrases";

const write = process.argv.includes("--yes");

const TARGETS: { table: string; cols: string[]; label: string }[] = [
  { table: "works", cols: ["description_sk", "description_en", "description_de", "description_pl", "material_note"], label: "dielo" },
  { table: "materials", cols: ["text_sk", "text_en", "text_de", "text_pl"], label: "materiál" },
];

async function main() {
  const url = guardDatabaseUrl();
  const fp = createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);
  console.log(`Databáza (odtlačok): ${fp}${write ? "" : "   — SKÚŠOBNÝ BEH, nič sa nezapíše"}\n`);
  const sql = postgres(url, { ssl: "require", max: 1 });
  let changed = 0;
  try {
    for (const { table, cols, label } of TARGETS) {
      const rows = await sql.unsafe(`select * from ${table} order by id`);
      for (const row of rows) {
        for (const col of cols) {
          const text = row[col] as string | null;
          if (!text) continue;
          const { clean, removed } = stripSales(text);
          if (!removed.length) continue;
          changed++;
          for (const r of removed) console.log(`✂ ${label} #${row.id} (${col}): „${r}"`);
          if (write) await sql.unsafe(`update ${table} set ${col} = $1 where id = $2`, [clean || null, row.id]);
        }
      }
    }
    console.log(changed ? `\n${write ? "Upravených" : "Upravilo by sa"} textov: ${changed}.` : "Žiadne predajné vety.");
    if (changed && !write) console.log("Zápis: npm run db:clean-sales -- --yes");
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
