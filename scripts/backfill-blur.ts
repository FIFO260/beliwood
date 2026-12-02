// ============================================================
// scripts/backfill-blur.ts — doplní rozmazanú miniatúru k starým fotkám
// (npm run db:backfill-blur)
// ============================================================
// Fáza 4b: nové fotky dostanú `blur_data` pri nahratí (lib/admin/image.ts).
// Tento skript ho vyrobí pre fotky diel, ktoré už v DB sú (blur_data IS NULL).
//  - súbor sa len ČÍTA (HTTP z Blobu alebo public/uploads), nič sa nenahráva
//    ani nemaže,
//  - zapisuje LEN stĺpec blur_data riadkov, kde je NULL → dá sa pustiť znova,
//  - poistka: guardDatabaseUrl() + vypíše odtlačok databázy (ako db:which).
// ============================================================

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { guardDatabaseUrl } from "./_env";
import { makeBlurData } from "../lib/admin/image";

async function loadBytes(url: string): Promise<Buffer> {
  if (url.startsWith("/")) return readFile(path.join(process.cwd(), "public", url));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const dbUrl = guardDatabaseUrl();
  console.log("odtlačok databázy:", createHash("sha256").update(new URL(dbUrl).hostname).digest("hex").slice(0, 10));
  const sql = postgres(dbUrl, { ssl: "require", max: 1 });
  try {
    const rows = await sql<{ id: number; url: string }[]>`select id, url from work_photos where blur_data is null order by id`;
    console.log(`fotiek bez blur_data: ${rows.length}`);
    let ok = 0;
    for (const r of rows) {
      try {
        const blur = await makeBlurData(await loadBytes(r.url));
        await sql`update work_photos set blur_data = ${blur} where id = ${r.id} and blur_data is null`;
        ok++;
      } catch (e) {
        console.warn(`  preskočené #${r.id}: ${e instanceof Error ? e.message : e}`);
      }
    }
    console.log(`hotovo: ${ok}/${rows.length}`);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
