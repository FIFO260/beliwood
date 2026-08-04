// ============================================================
// lib/db/seed.ts — SEED SKRIPT
// ============================================================
// Jednorazový skript ktorý naplní prázdnu Postgres databázu
// dátami z pôvodných TypeScript súborov (products.ts, wood.ts...).
//
// Spustenie:
//   DATABASE_URL="postgresql://..." npx tsx lib/db/seed.ts
//
// Spustiť len raz — alebo keď chceš resetovať DB na default dáta.
// ============================================================

// postgres.js = rovnaký driver aký používa Next.js app
// Netreba ďalší package (@neondatabase/serverless bol tu predtým)
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

// Importujeme defaultné dáta z pôvodných TypeScript súborov.
// lib/products.ts, lib/wood.ts, lib/portfolio.ts sú zdrojom "pravdy"
// pre počiatočné seed dáta.
import { products } from "../products";
import { woodProducts } from "../wood";
import { portfolioItems } from "../portfolio";

async function seed() {
  // Priame spojenie — tu nepotrebujeme Next.js globalThis caching
  const client = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  const db = drizzle(client, { schema });

  console.log("Seeding databázy...");

  // ── Products ──────────────────────────────────────────────
  // Vymažeme existujúce záznamy a vložíme defaultné produkty.
  // delete() bez where() = DELETE FROM products (celá tabuľka)
  await db.delete(schema.productsTable);
  await db.insert(schema.productsTable).values(products);
  console.log(`  ✓ ${products.length} produktov`);

  // ── Wood Products ─────────────────────────────────────────
  await db.delete(schema.woodProductsTable);
  await db.insert(schema.woodProductsTable).values(woodProducts);
  console.log(`  ✓ ${woodProducts.length} drevených produktov`);

  // ── Portfolio Items ───────────────────────────────────────
  await db.delete(schema.portfolioItemsTable);
  await db.insert(schema.portfolioItemsTable).values(portfolioItems);
  console.log(`  ✓ ${portfolioItems.length} portfolio položiek`);

  // ── Homepage Settings (default) ───────────────────────────
  // onConflictDoNothing: ak id=1 už existuje (z predchádzajúceho seedu), nič nerob
  await db
    .insert(schema.homepageSettingsTable)
    .values({
      id: 1,
      featuredWoodIds:    [],
      showcaseProductIds: [],
      stats:              [10, 5, 100, 200],
      about: { badge: "", title: "", p1: "", p2: "", link: "", img: "" },
    })
    .onConflictDoNothing();
  console.log("  ✓ homepage settings");

  console.log("\nSeed dokončený!");
  // Zatvoríme connection pool a ukončíme proces
  await client.end();
  process.exit(0);
}

seed().catch((e) => {
  console.error("Seed zlyhal:", e);
  process.exit(1);
});
