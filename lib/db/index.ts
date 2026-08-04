// ============================================================
// lib/db/index.ts — PRIPOJENIE K DATABÁZE
// ============================================================
// Používame "postgres" (postgres.js) — klasický TCP driver.
// Je najspoľahlivejší v Next.js pretože nepoužíva fetch()
// (Next.js patchuje fetch pre caching, čo interferovalo
// s neon-http driverom).
//
// V produkcii na Verceli funguje rovnako — Neon akceptuje
// štandardné TCP Postgres spojenia.
//
// drizzle() zabalí klienta do ORM.
// ============================================================

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

// V Next.js sa tento modul môže importovať viackrát počas hot-reload.
// Aby sme nevytvárali nové spojenia pri každom reloade, cachujeme
// inštanciu v globalThis (Node.js globálny objekt).
const globalForDb = globalThis as unknown as { _pgClient?: postgres.Sql };

const client =
  globalForDb._pgClient ??
  postgres(process.env.DATABASE_URL!, {
    // ssl: "require" je potrebný pre Neon (šifrované spojenie)
    ssl: "require",
    // max: maximálny počet súbežných spojení v connection poole
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  // V dev mode uložíme do globalThis aby hot-reload nevytváral nové spojenia
  globalForDb._pgClient = client;
}

export const db = drizzle(client, { schema });
