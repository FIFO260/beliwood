// ============================================================
// scripts/prod-file-audit.ts — chýbajú produkčné súbory fotiek? (LEN ČÍTA)
// ============================================================
// Po strate uploads/1795862626632-… (fotka diela #1, 2026-12-07).
// Spúšťa FILIP vo svojom termináli (adresu produkčnej DB nikomu nedáva):
//
//   PROD_DATABASE_URL='<produkčná adresa z Neon>' npx tsx scripts/prod-file-audit.ts
//
// Skúška na dev vetve (len na overenie skriptu, rovnaký beh):
//   node --env-file=.env.local node_modules/.bin/tsx scripts/prod-file-audit.ts --dev
//
// Robí:
//  1) overí odtlačok = PRODUKCIA (0331b4f6b1), inak skončí,
//  2) všetko beží v JEDNEJ transakcii „read only" (sql.begin("read only")).
//     Neon pri priamom spojení ignoruje štartovací parameter
//     default_transaction_read_only (Filip 2026-12-07) a SET SESSION by
//     neprežil prípadné nové spojenie poolu — transakcia áno. Pred prvým
//     dopytom sa overí: show transaction_read_only = on A skúšobný zápis
//     (update … where false) zlyhá s „read-only"; inak skript skončí.
//  3) vypíše všetky adresy súborov, na ktoré ukazuje databáza (diela,
//     výrezy, materiály, staré tabuľky, domov) a pre každú stav HEAD
//     požiadavky na verejnú adresu (200 = existuje, 404 = chýba),
//  4) vypíše históriu zmien od 2026-12-05 (mazanie, výrezy, upratanie,
//     prihlásenia) — kto, kedy, čo; bez hesiel a adries DB.
// Nič nezapisuje do DB ani do Blobu.
// ============================================================

import { createHash } from "node:crypto";
import postgres from "postgres";

const PROD_FINGERPRINT = "0331b4f6b1";
const DEV_FINGERPRINT = "311bd0b757";

async function main() {
  // --dev: skúška skriptu na dev vetve (DATABASE_URL z .env.local), inak produkcia
  const dev = process.argv.includes("--dev");
  const url = dev ? process.env.DATABASE_URL : process.env.PROD_DATABASE_URL;
  if (!url) throw new Error(dev ? "Chýba DATABASE_URL (.env.local)." : "Chýba PROD_DATABASE_URL (pozri návod v hlavičke súboru).");
  const fp = createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);
  const expected = dev ? DEV_FINGERPRINT : PROD_FINGERPRINT;
  if (fp !== expected) throw new Error(`Nečakaná databáza (odtlačok ${fp}, čakám ${expected}).`);

  const sql = postgres(url, { ssl: "require", max: 1 });
  try {
    await sql.begin("read only", async (tx) => {
      await audit(tx, fp);
    });
  } finally {
    await sql.end();
  }
}

/** Overí, že transakcia naozaj nič nezapíše — inak výnimka (a koniec). */
async function assertReadOnly(tx: postgres.TransactionSql) {
  const [ro] = await tx`show transaction_read_only`;
  if (ro.transaction_read_only !== "on") throw new Error("Spojenie nie je len na čítanie — končím.");
  // skúšobný zápis, ktorý by aj tak nič nezmenil (where false); v read-only
  // transakcii ho Postgres musí odmietnuť (kód 25006). Beží v savepointe,
  // aby chyba neukončila celú transakciu.
  let refused = false;
  try {
    await tx.savepoint((sp) => sp`update admin_users set username = username where false`);
  } catch (e) {
    refused = (e as { code?: string }).code === "25006";
  }
  if (!refused) throw new Error("Skúšobný zápis NEBOL odmietnutý — spojenie nie je len na čítanie, končím.");
}

async function audit(sql: postgres.TransactionSql, fp: string) {
  {
    await assertReadOnly(sql);

    const refs = await sql<{ source: string; id: string; url: string }[]>`
      select 'works.photo' as source, (work_id::text || '/' || id::text) as id, url from work_photos
      union all select 'works.photo-cutout', (work_id::text || '/' || id::text), cutout_url from work_photos where cutout_url is not null
      union all select 'works.cutout', id::text, cutout_url from works where cutout_url is not null
      union all select 'materials.photo', (material_id::text || '/' || id::text), url from material_photos
      union all select 'products.img', id::text, img from products where img is not null and img <> ''
      union all select 'portfolio_items.img', id::text, img from portfolio_items where img is not null and img <> ''
      union all select 'wood_products.img', id::text, img from wood_products where img is not null and img <> ''
      union all select 'homepage.portrait', '1', content->>'portraitUrl' from homepage_settings where content->>'portraitUrl' is not null`;

    console.log(`Odtlačok ${fp} (${fp === PROD_FINGERPRINT ? "produkcia" : "dev vetva"}), transakcia len na čítanie (overené: show + odmietnutý zápis).\n`);
    console.log("ZDROJ                 ID        STAV  SÚBOR");
    const byUrl = new Map<string, number>();
    let missing = 0;
    for (const r of refs) {
      let status: number | string = "-";
      if (/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(r.url)) {
        if (!byUrl.has(r.url)) {
          const st = (await fetch(r.url, { method: "HEAD" })).status;
          byUrl.set(r.url, st);
          if (st === 404) missing++; // počíta rôzne SÚBORY, nie riadky
        }
        status = byUrl.get(r.url)!;
      } else status = r.url.startsWith("/") ? "lokál" : "cudzí";
      const path = r.url.replace(/^https:\/\/[^/]+\//, "");
      console.log(`${r.source.padEnd(21)} ${r.id.padEnd(9)} ${String(status).padEnd(5)} ${path}`);
    }
    console.log(`\nAdries v DB: ${refs.length}, rôznych Blob súborov: ${byUrl.size}, CHÝBAJÚCICH SÚBOROV (404): ${missing}`);

    const log = await sql`
      select a.created_at, coalesce(u.username, '—') as who, a.action, a.entity, a.entity_id, a.label
      from activity_log a left join admin_users u on u.id = a.user_id
      where a.created_at > '2026-12-05' order by a.created_at`;
    console.log(`\nHistória od 2026-12-05 (${log.length} záznamov):`);
    for (const r of log) {
      console.log(`${r.created_at.toISOString()}  ${String(r.who).padEnd(8)} ${String(r.action).padEnd(12)} ${r.entity} ${r.entity_id ?? ""} ${r.label ?? ""}`);
    }
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
