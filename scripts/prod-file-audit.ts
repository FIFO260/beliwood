// ============================================================
// scripts/prod-file-audit.ts — chýbajú produkčné súbory fotiek? (LEN ČÍTA)
// ============================================================
// Po strate uploads/1795862626632-… (fotka diela #1, 2026-12-07).
// Spúšťa FILIP vo svojom termináli (adresu produkčnej DB nikomu nedáva):
//
//   PROD_DATABASE_URL='<produkčná adresa z Neon>' npx tsx scripts/prod-file-audit.ts
//
// Robí:
//  1) overí odtlačok = PRODUKCIA (0331b4f6b1), inak skončí,
//  2) otvorí spojenie v režime LEN NA ČÍTANIE (default_transaction_read_only),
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

async function main() {
  const url = process.env.PROD_DATABASE_URL;
  if (!url) throw new Error("Chýba PROD_DATABASE_URL (pozri návod v hlavičke súboru).");
  const fp = createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);
  if (fp !== PROD_FINGERPRINT) throw new Error(`Toto nie je produkčná DB (odtlačok ${fp}) — audit je len pre produkciu.`);

  const sql = postgres(url, { ssl: "require", max: 1, connection: { default_transaction_read_only: true } });
  try {
    const [ro] = await sql`show transaction_read_only`;
    if (ro.transaction_read_only !== "on") throw new Error("Spojenie nie je len na čítanie — končím.");

    const refs = await sql<{ source: string; id: string; url: string }[]>`
      select 'works.photo' as source, (work_id::text || '/' || id::text) as id, url from work_photos
      union all select 'works.cutout', id::text, cutout_url from works where cutout_url is not null
      union all select 'materials.photo', (material_id::text || '/' || id::text), url from material_photos
      union all select 'products.img', id::text, img from products where img is not null and img <> ''
      union all select 'portfolio_items.img', id::text, img from portfolio_items where img is not null and img <> ''
      union all select 'wood_products.img', id::text, img from wood_products where img is not null and img <> ''
      union all select 'homepage.portrait', '1', content->>'portraitUrl' from homepage_settings where content->>'portraitUrl' is not null`;

    console.log(`Odtlačok ${fp} (produkcia), spojenie len na čítanie.\n`);
    console.log("ZDROJ                 ID        STAV  SÚBOR");
    const byUrl = new Map<string, number>();
    let missing = 0;
    for (const r of refs) {
      let status: number | string = "-";
      if (/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(r.url)) {
        if (!byUrl.has(r.url)) byUrl.set(r.url, (await fetch(r.url, { method: "HEAD" })).status);
        status = byUrl.get(r.url)!;
        if (status === 404) missing++;
      } else status = r.url.startsWith("/") ? "lokál" : "cudzí";
      const path = r.url.replace(/^https:\/\/[^/]+\//, "");
      console.log(`${r.source.padEnd(21)} ${r.id.padEnd(9)} ${String(status).padEnd(5)} ${path}`);
    }
    console.log(`\nAdries v DB: ${refs.length}, rôznych Blob súborov: ${byUrl.size}, CHÝBA (404): ${missing}`);

    const log = await sql`
      select a.created_at, coalesce(u.username, '—') as who, a.action, a.entity, a.entity_id, a.label
      from activity_log a left join admin_users u on u.id = a.user_id
      where a.created_at > '2026-12-05' order by a.created_at`;
    console.log(`\nHistória od 2026-12-05 (${log.length} záznamov):`);
    for (const r of log) {
      console.log(`${r.created_at.toISOString()}  ${String(r.who).padEnd(8)} ${String(r.action).padEnd(12)} ${r.entity} ${r.entity_id ?? ""} ${r.label ?? ""}`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("Chyba:", e instanceof Error ? e.message : e);
  process.exit(1);
});
