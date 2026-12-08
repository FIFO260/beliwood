// ============================================================
// scripts/robot-fixture.ts — pomocník Robot Framework testov (fáza 4c)
// ============================================================
// Volá ho LEN sada testov v robot/ (robot/libraries/fixture.py):
//   node --env-file=.env.local node_modules/.bin/tsx scripts/robot-fixture.ts <príkaz> [argumenty]
//
// Robí veci, ktoré cez web (admin API) urobiť nejde:
//   check                    – len overí poistky a vypíše odtlačok DB
//   arm-password-change      – testovací účet si musí znova zmeniť heslo
//   restore-password         – heslo testovacieho účtu späť na RF_PASSWORD
//                              z .env.local (po prerušenom teste zmeny hesla)
//   clear-attempts <meno>    – vynuluje limit pokusov o prihlásenie
//                              (testovací účet, jednorazové meno, test. IP)
//   leftovers                – ID diel, ktoré po sebe nechal test (aj
//                              prerušený); zmaže ich Robot cez admin API
//   files-exist <url…>       – existujú ešte súbory fotiek? (Blob / disk)
//   end-sessions             – odhlási testovací účet zo všetkých zariadení
//   share-photo <z> <do>     – skopíruje riadok prvej fotky diela <z> do
//                              diela <do> (ten istý súbor v dvoch dielach;
//                              LEN medzi dielami s názvom „RF …")
//   stat-views [cesta]       – súčet zobrazení v page_stats_daily (celkom,
//                              alebo len pre jednu cestu); LEN ČÍTA
//   unpublished-work         – ID nejakého nezverejneného diela (alebo null);
//                              LEN ČÍTA (test, že koncept sa nepočíta)
// Výstup: jeden riadok JSON. Nikdy nevypisuje heslá ani adresu DB.
//
// POISTKY (Filip 2026-12-06) — pred AKÝMKOĽVEK príkazom:
//  1) DATABASE_URL = Neon DEV vetva (odtlačok 311bd0b757); produkcia
//     (0331b4f6b1) aj čokoľvek iné → koniec. Exportovaná premenná,
//     ktorá sa líši od .env.local → koniec (guardDatabaseUrl).
//  2) RF_USER musí začínať „rf" a nesmie byť filip/matej. Skript
//     mení LEN tento účet a jednorazové meno začínajúce „rf-".
//  3) Diela: LEN s názvom „RF …" alebo koncepty bez názvu, ktoré
//     podľa histórie založil RF_USER.
// ============================================================

import { createHash } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, like, or, sql } from "drizzle-orm";
import { guardDatabaseUrl } from "./_env";

export const DEV_FINGERPRINT = "311bd0b757";
export const PROD_FINGERPRINT = "0331b4f6b1";
/** Mená, ktoré test nikdy nesmie použiť (skutočné účty). */
const REAL_ACCOUNTS = new Set(["filip", "matej"]);
/** IP adresy, ktorých počítadlá smie test vynulovať: localhost a testovací rozsah 203.0.113.x (RFC 5737). */
const TEST_IP = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1|unknown|203\.0\.113\.\d{1,3})$/;

const fingerprintOf = (url: string) => createHash("sha256").update(new URL(url).hostname).digest("hex").slice(0, 10);

class Refused extends Error {}

/** Je meno povolené ako testovací účet? (zdieľané pravidlo s robot/libraries/guards.py) */
export function isTestAccountName(name: string | undefined): name is string {
  if (!name) return false;
  const n = name.trim().toLowerCase();
  return n.startsWith("rf") && !REAL_ACCOUNTS.has(n);
}

function guards(): { rfUser: string } {
  const url = guardDatabaseUrl(); // pri exportovanej inej DATABASE_URL skončí sám
  const fp = fingerprintOf(url);
  if (fp === PROD_FINGERPRINT) throw new Refused("DATABASE_URL je PRODUKCIA — testy sa produkcie nikdy nedotknú.");
  if (fp !== DEV_FINGERPRINT) throw new Refused(`DATABASE_URL nie je dev vetva (odtlačok ${fp}).`);
  const rfUser = process.env.RF_USER?.trim();
  if (!isTestAccountName(rfUser)) {
    throw new Refused("RF_USER chýba, nezačína „rf“ alebo je to skutočný účet (filip/matej).");
  }
  return { rfUser };
}

async function main() {
  const [command, ...args] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const { rfUser } = guards();

  // DB a knižnice až PO poistkách (lib/db/index sa pripája podľa DATABASE_URL)
  const { db } = await import("../lib/db/index");
  const schema = await import("../lib/db/schema");
  const { attemptKeys } = await import("../lib/auth/rateLimit");

  const [user] = await db
    .select({ id: schema.adminUsersTable.id })
    .from(schema.adminUsersTable)
    .where(sql`lower(${schema.adminUsersTable.username}) = ${rfUser.toLowerCase()}`);
  if (!user) throw new Refused(`Účet RF_USER neexistuje v dev DB — vytvor ho: npm run admin:user`);

  switch (command) {
    case "check":
      return { ok: true, fingerprint: DEV_FINGERPRINT };

    case "arm-password-change": {
      // LEN riadok testovacieho účtu (where id = …)
      await db.update(schema.adminUsersTable).set({ mustChangePassword: true }).where(eq(schema.adminUsersTable.id, user.id));
      return { ok: true };
    }

    case "restore-password": {
      // Test povinnej zmeny mení heslo RF_PASSWORD → dočasné → späť. Ak sa
      // beh preruší uprostred, účet ostane s dočasným heslom, ktoré už nikto
      // nepozná. Tu sa vráti na RF_PASSWORD (do DB ide len scrypt hash, nič sa
      // nevypisuje). LEN riadok testovacieho účtu; povinnú zmenu nemení.
      const password = process.env.RF_PASSWORD ?? "";
      const { MIN_PASSWORD_LENGTH, hashPassword } = await import("../lib/auth/password");
      if (password.length < MIN_PASSWORD_LENGTH) throw new Refused("RF_PASSWORD chýba alebo je kratšie ako minimum.");
      await db
        .update(schema.adminUsersTable)
        .set({ passwordHash: await hashPassword(password) })
        .where(eq(schema.adminUsersTable.id, user.id));
      return { ok: true };
    }

    case "clear-attempts": {
      const names = [rfUser];
      for (const a of args) {
        if (TEST_IP.test(a)) continue;
        if (!a.toLowerCase().startsWith("rf-") || REAL_ACCOUNTS.has(a.toLowerCase())) {
          throw new Refused(`clear-attempts: „${a}“ nie je jednorazové testovacie meno (rf-…) ani testovacia IP.`);
        }
        names.push(a);
      }
      const ips = ["127.0.0.1", "::1", "::ffff:127.0.0.1", "unknown", ...args.filter((a) => TEST_IP.test(a))];
      // kľúče = odtlačky (IP, meno) — každá kombinácia; rovnaký výpočet ako prihlásenie
      const keys = new Set<string>();
      for (const ip of ips) for (const name of names) for (const k of attemptKeys(ip, name)) keys.add(k);
      const deleted = await db
        .delete(schema.loginAttemptsTable)
        .where(inArray(schema.loginAttemptsTable.key, [...keys]))
        .returning({ key: schema.loginAttemptsTable.key });
      return { ok: true, cleared: deleted.length };
    }

    case "leftovers": {
      // koncepty bez názvu, ktoré podľa histórie založil testovací účet
      const created = await db
        .select({ id: schema.activityLogTable.entityId })
        .from(schema.activityLogTable)
        .where(
          and(
            eq(schema.activityLogTable.userId, user.id),
            eq(schema.activityLogTable.action, "create"),
            eq(schema.activityLogTable.entity, "work"),
          ),
        );
      const createdIds = created.map((r) => r.id).filter((x): x is number => typeof x === "number");
      const rows = await db
        .select({ id: schema.worksTable.id, name: schema.worksTable.nameSk, status: schema.worksTable.status })
        .from(schema.worksTable)
        .where(
          or(
            like(schema.worksTable.nameSk, "RF %"),
            createdIds.length
              ? and(inArray(schema.worksTable.id, createdIds), eq(schema.worksTable.nameSk, ""))
              : sql`false`,
          ),
        );
      return { ok: true, works: rows };
    }

    case "files-exist": {
      const result: Record<string, boolean> = {};
      for (const url of args) result[url] = await fileExists(url);
      return { ok: true, files: result };
    }

    case "end-sessions": {
      const deleted = await db
        .delete(schema.adminSessionsTable)
        .where(eq(schema.adminSessionsTable.userId, user.id))
        .returning({ id: schema.adminSessionsTable.id });
      return { ok: true, ended: deleted.length };
    }

    case "share-photo": {
      // Test poistky „nemazať súbor, ktorý ešte niekto používa": dva
      // riadky s tou istou adresou. Obe diela MUSIA byť testovacie (RF …).
      const [from, to] = args.map(Number);
      if (!Number.isInteger(from) || !Number.isInteger(to)) throw new Refused("share-photo <z> <do>: dve ID diel.");
      const works = await db
        .select({ id: schema.worksTable.id, name: schema.worksTable.nameSk })
        .from(schema.worksTable)
        .where(inArray(schema.worksTable.id, [from, to]));
      if (works.length !== 2 || !works.every((w) => w.name.startsWith("RF "))) {
        throw new Refused("share-photo: obe diela musia existovať a mať názov „RF …“.");
      }
      const [photo] = await db
        .select()
        .from(schema.workPhotosTable)
        .where(eq(schema.workPhotosTable.workId, from))
        .orderBy(schema.workPhotosTable.sortOrder)
        .limit(1);
      if (!photo) throw new Refused("share-photo: dielo nemá fotku.");
      await db.insert(schema.workPhotosTable).values({
        workId: to,
        url: photo.url,
        width: photo.width,
        height: photo.height,
        palette: photo.palette,
        sortOrder: 0,
      });
      return { ok: true, url: photo.url };
    }

    case "stat-views": {
      // fáza 5: LEN číta súhrnné počty (nič nemení)
      const where = args[0] ? sql`where path = ${args[0]}` : sql``;
      const rows = await db.execute<{ n: number }>(
        sql`select coalesce(sum(views), 0)::int as n from page_stats_daily ${where}`,
      );
      return { ok: true, views: Number(rows[0]?.n ?? 0) };
    }

    case "unpublished-work": {
      const [w] = await db
        .select({ id: schema.worksTable.id })
        .from(schema.worksTable)
        .where(sql`${schema.worksTable.status} <> 'published'`)
        .limit(1);
      return { ok: true, id: w?.id ?? null };
    }

    default:
      throw new Refused(`Neznámy príkaz „${command ?? ""}“.`);
  }
}

/**
 * Existuje súbor fotky? Len súbory TESTOVACIEHO prostredia:
 *  - lokálne /uploads/<meno> → public/uploads,
 *  - Blob iba pod dev/uploads/ — pýtame sa API (head), nie CDN cache.
 */
async function fileExists(url: string): Promise<boolean> {
  if (/^\/uploads\/[\w.-]+$/.test(url)) {
    try {
      await access(path.join(process.cwd(), "public", "uploads", path.basename(url)));
      return true;
    } catch {
      return false;
    }
  }
  const u = new URL(url);
  if (!u.hostname.endsWith(".blob.vercel-storage.com") || !u.pathname.startsWith("/dev/uploads/")) {
    throw new Refused(`files-exist: ${u.pathname} nie je súbor z dev/uploads/.`);
  }
  const { head, BlobNotFoundError } = await import("@vercel/blob");
  try {
    await head(url);
    return true;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return false;
    throw e;
  }
}

main()
  .then((out) => {
    console.log(JSON.stringify(out));
    process.exit(0); // pool spojení z lib/db by inak držal proces
  })
  .catch((e) => {
    const refused = e instanceof Refused;
    console.log(JSON.stringify({ ok: false, refused, error: e instanceof Error ? e.message : String(e) }));
    process.exit(refused ? 3 : 1);
  });
