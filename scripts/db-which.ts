// ============================================================
// scripts/db-which.ts — ku ktorej databáze je pripojený vývoj?
// (npm run db:which) — LEN ČÍTA, nič nemení
// ============================================================
// Filip 2026-12-02: všetky zmeny DB najprv na Neon DEV vetve.
// Tento skript ukáže, či .env.local naozaj mieri inam ako predtým —
// BEZ toho, aby vypísal adresu alebo heslo:
//  - „odtlačok" = prvých 10 znakov SHA-256 z mena servera (hostu).
//    Z odtlačku sa adresa nedá spätne zistiť, ale dve rôzne vetvy
//    Neon (rôzne hosty) majú rôzny odtlačok.
//  - počty riadkov v tabuľkách (jedna SELECT count(*) na tabuľku).
// ============================================================

import { createHash } from "node:crypto";
import postgres from "postgres";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL nie je nastavená (.env.local)");
  const host = new URL(url).hostname;
  const fingerprint = createHash("sha256").update(host).digest("hex").slice(0, 10);

  const sql = postgres(url, { ssl: "require", max: 1 });
  try {
    const counts: Record<string, number> = {};
    for (const t of ["portfolio_items", "products", "wood_products", "orders", "homepage_settings"]) {
      const [row] = await sql.unsafe(`select count(*)::int as n from "${t}"`);
      counts[t] = row.n;
    }
    const [mig] = await sql`select to_regclass('drizzle.__drizzle_migrations') is not null as present`;
    console.log(`odtlačok servera: ${fingerprint}`);
    console.log("počty riadkov:", counts);
    console.log(`tabuľka migrácií: ${mig.present ? "áno" : "nie (baseline ešte nie je označený)"}`);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
