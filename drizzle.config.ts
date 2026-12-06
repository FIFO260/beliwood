// ============================================================
// drizzle.config.ts — KONFIGURÁCIA DRIZZLE KIT
// ============================================================
import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";
import { guardDatabaseUrl } from "./scripts/_env";

// drizzle-kit číta .env nie .env.local — načítame manuálne
dotenv.config({ path: ".env.local" });

// POISTKA (Filip 2026-12-02): dotenv NEPREPÍŠE premennú exportovanú v
// termináli → `db:migrate` by mohol ticho bežať na produkcii. Ak sa
// DATABASE_URL líši od .env.local, skončí s varovaním (scripts/_env.ts).
if (process.env.DATABASE_URL) guardDatabaseUrl();

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
