// ============================================================
// /api/track — počítadlo zobrazení stránok (fáza 5)
// ============================================================
// POST { path, lang } zvýši súhrnný počet pre (deň, stránka, jazyk,
// zariadenie) o 1. NIČ viac sa neukladá: žiadne IP, žiadny User-Agent,
// žiadny odtlačok návštevníka, žiadne cookies (Filip 2026-12-08).
//
// Vždy odpovedá 204 (aj keď sa nič nezapísalo), aby sa z odpovede
// nedalo nič vyčítať. Poradie: vypínače → overenie → databáza.
//  1. Zapisuje sa len v produkcii (alebo v `next dev` s STATS_DEV=1 —
//     vtedy do DEV databázy).
//  2. Rovnaký pôvod (Origin / Sec-Fetch-Site), nie robot, limit v PAMÄTI.
//     IP sa používa len ako kľúč limitu v pamäti servera na pár minút
//     (lib/rateLimit.ts), nikam sa nezapisuje.
//  3. Prihlásený admin (Filip, Matej) sa nepočíta.
//  4. Cesta musí byť na zozname verejných stránok; dielo musí existovať
//     a byť zverejnené, druh materiálu musí existovať — inak by sa dali
//     do tabuľky nasypať vymyslené cesty.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { materialsTable, worksTable } from "@/lib/db/schema";
import { SESSION_COOKIE, readSession } from "@/lib/auth/session";
import { sameOrigin } from "@/lib/auth/guard";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { deviceType, isBot, isLocale, normalizePath } from "@/lib/stats/classify";

const done = () => new NextResponse(null, { status: 204 });

/** Zapisuje sa len v produkcii (na Verceli aj preview ma VERCEL_ENV=preview → nie). */
function enabled(): boolean {
  if (process.env.STATS_DEV === "1" && process.env.NODE_ENV !== "production") return true;
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
}

export async function POST(req: NextRequest) {
  if (!enabled()) return done();

  // rovnaký pôvod: prehliadač pošle Sec-Fetch-Site (sendBeacon z našej stránky = same-origin);
  // záložne hlavička Origin
  const site = req.headers.get("sec-fetch-site");
  if (site ? site !== "same-origin" : !sameOrigin(req)) return done();

  const ua = req.headers.get("user-agent");
  if (isBot(ua)) return done();

  // limit v pamäti: 60 zobrazení / 10 min na IP (bežný človek má pod 20)
  if (!checkRateLimit(`track:${getClientIp(req)}`, 60, 10 * 60 * 1000).allowed) return done();

  // telo najviac 1 KB
  const text = await req.text().catch(() => "");
  if (text.length > 1024) return done();
  let body: { path?: unknown; lang?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }
  if (!isLocale(body.lang)) return done();
  const target = normalizePath(body.path);
  if (!target) return done();

  try {
    // admin sa nepočíta (cookie je len na jeho zariadení)
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (token && (await readSession(token))) return done();

    let workId: number | null = null;
    if (target.kind === "work") {
      const [w] = await db
        .select({ id: worksTable.id })
        .from(worksTable)
        .where(and(eq(worksTable.id, target.workId), eq(worksTable.status, "published")))
        .limit(1);
      if (!w) return done();
      workId = w.id;
    } else if (target.kind === "material") {
      const key = target.path.slice("/materialy/".length);
      // druh existuje ako zverejnený materiál, alebo ho používa zverejnené dielo
      const [m] = await db
        .select({ id: materialsTable.id })
        .from(materialsTable)
        .where(and(eq(materialsTable.key, key), eq(materialsTable.status, "published")))
        .limit(1);
      if (!m) {
        const [w] = await db
          .select({ id: worksTable.id })
          .from(worksTable)
          .where(and(eq(worksTable.wood, key), eq(worksTable.status, "published")))
          .limit(1);
        if (!w) return done();
      }
    }

    // jeden zápis: deň podľa času v Bratislave, upsert „views + 1"
    await db.execute(sql`
      insert into page_stats_daily (day, path, lang, device, work_id, views)
      values ((now() at time zone 'Europe/Bratislava')::date, ${target.path}, ${body.lang},
              ${deviceType(ua ?? "")}::device_type, ${workId}, 1)
      on conflict (day, path, lang, device)
      do update set views = page_stats_daily.views + 1`);
  } catch (e) {
    // štatistika nikdy nesmie rozbiť stránku
    console.error("[track]", e instanceof Error ? e.message : e);
  }
  return done();
}
