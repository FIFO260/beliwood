// ============================================================
// scripts/_env.ts — poistka: ktorá DATABASE_URL sa naozaj použije?
// ============================================================
// `node --env-file=.env.local` NEPREPÍŠE premennú, ktorá je už
// exportovaná v termináli (export DATABASE_URL=…). Skript by potom
// ticho bežal na INEJ databáze, než je v .env.local — napr. na
// produkcii, keď si myslíš, že si na dev vetve (Filip 2026-12-02).
//
// guardDatabaseUrl() porovná odtlačok hosta z procesu s odtlačkom
// z .env.local; ak sa líšia, VYPÍŠE varovanie (odtlačky, nie adresy)
// a skončí. Pokračovať sa dá len vedome: --allow-exported-env.
// Zavolať na začiatku každého skriptu, ktorý sa pripája k DB.
// ============================================================

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const fp = (url: string) => createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);

export function guardDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL nie je nastavená (.env.local)");

  let fromFile: string | null = null;
  try {
    const line = readFileSync(".env.local", "utf8")
      .split("\n")
      .find((l) => /^\s*DATABASE_URL\s*=/.test(l));
    fromFile = line ? line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "") : null;
  } catch {
    /* .env.local neexistuje — nič na porovnanie */
  }

  if (fromFile && fromFile !== url && !process.argv.includes("--allow-exported-env")) {
    console.error(
      [
        "⚠ POZOR: DATABASE_URL je exportovaná v termináli a líši sa od .env.local.",
        `  používa sa (z terminálu): odtlačok ${fp(url)}`,
        `  v .env.local:             odtlačok ${fp(fromFile)}`,
        "  `node --env-file` exportovanú premennú NEPREPÍŠE.",
        "  Oprava: v termináli spusti `unset DATABASE_URL` a skús znova.",
        "  Ak je to naozaj zámer: pridaj --allow-exported-env.",
      ].join("\n"),
    );
    process.exit(2);
  }
  return url;
}
