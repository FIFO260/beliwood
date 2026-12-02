// ============================================================
// scripts/db-baseline.ts — označí 0000_baseline ako POUŽITÚ
// (npm run db:baseline -- --yes)
// ============================================================
// PREČO: tabuľky v databáze vznikli cez `drizzle-kit push`, bez
// migrácií. drizzle/0000_baseline.sql ich len popisuje. Keby ho
// `db:migrate` spustil, CREATE TABLE by zlyhal (tabuľky existujú).
// Preto ho NESPÚŠŤAME, iba zapíšeme do drizzle.__drizzle_migrations,
// že je hotový — presne tak, ako by to urobil drizzle (rovnaký hash
// súboru a čas z drizzle/meta/_journal.json). Ďalšie migrácie
// (0001_…) potom `npm run db:migrate` spustí normálne.
//
// BEZPEČNOSŤ (Filip 2026-12-02):
//  - spúšťa sa LEN na Neon DEV vetve a LEN po potvrdenej zálohe,
//  - bez prepínača --yes nič nezapíše (len vypíše, čo by urobil),
//  - ak je baseline už zapísaný, neurobí nič (dá sa spustiť znova).
// ============================================================

import postgres from "postgres";
import { readMigrationFiles } from "drizzle-orm/migrator";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL nie je nastavená (.env.local)");
  const write = process.argv.includes("--yes");

  const [baseline] = readMigrationFiles({ migrationsFolder: "./drizzle" });
  if (!baseline) throw new Error("drizzle/0000_baseline.sql sa nenašiel");

  const sql = postgres(url, { ssl: "require", max: 1 });
  try {
    // tabuľky musia existovať — inak by baseline nemal čo popisovať
    const [t] = await sql`select to_regclass('public.portfolio_items') is not null as ok`;
    if (!t.ok) throw new Error("tabuľka portfolio_items neexistuje — je to správna databáza?");

    const [exists] = await sql`select to_regclass('drizzle.__drizzle_migrations') is not null as present`;
    if (exists.present) {
      const rows = await sql`select hash from drizzle.__drizzle_migrations where hash = ${baseline.hash}`;
      if (rows.length) {
        console.log("Baseline je už označený — nič netreba.");
        return;
      }
    }
    console.log(`Baseline: hash ${baseline.hash.slice(0, 12)}…, čas ${baseline.folderMillis}`);
    if (!write) {
      console.log("Skúšobný beh (bez --yes): nič sa nezapísalo.");
      return;
    }
    // rovnaká štruktúra, akú si vytvára drizzle migrator
    await sql`create schema if not exists drizzle`;
    await sql`create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)`;
    await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${baseline.hash}, ${baseline.folderMillis})`;
    console.log("Hotovo: baseline označený ako použitý.");
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
