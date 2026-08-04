// ============================================================
// drizzle.config.ts — KONFIGURÁCIA DRIZZLE KIT
// ============================================================
import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// drizzle-kit číta .env nie .env.local — načítame manuálne
dotenv.config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
