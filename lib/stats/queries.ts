// ============================================================
// lib/stats/queries.ts — čítanie štatistík pre /admin/statistiky
// ============================================================
// Všetko sa počíta SQL-om z tabuľky page_stats_daily (súhrnné počty).
// „Dnes" a hranice dní sú v čase Europe/Bratislava (rovnako ako zápis
// v app/api/track). Žiadni „unikátni návštevníci" — len zobrazenia.
// ============================================================

import { sql } from "drizzle-orm";
import { db } from "@/lib/db/index";

export const PERIODS = ["7d", "30d", "12m"] as const;
export type Period = (typeof PERIODS)[number];

export const parsePeriod = (v: unknown): Period =>
  (PERIODS as readonly string[]).includes(v as string) ? (v as Period) : "30d";

/** Zobrazenia sa uchovávajú 13 mesiacov. */
export const RETENTION_MONTHS = 13;

const TODAY = sql`(now() at time zone 'Europe/Bratislava')::date`;

export interface StatsData {
  totals: { today: number; d7: number; d30: number; m12: number };
  /** stĺpce grafu: dni (7d, 30d) alebo mesiace (12m), chýbajúce = 0 */
  series: { label: string; views: number }[];
  granularity: "day" | "month";
  topPages: { path: string; views: number }[];
  topWorks: { workId: number; name: string; views: number }[];
  langs: { key: string; views: number }[];
  devices: { key: string; views: number }[];
  total: number;
}

/** Začiatok obdobia ako SQL výraz (dátum). Zátvorky sú nutné: `${from}::date` by inak pretypovalo len číslo za mínusom. */
function since(period: Period) {
  if (period === "7d") return sql`(${TODAY} - 6)`;
  if (period === "30d") return sql`(${TODAY} - 29)`;
  return sql`(date_trunc('month', ${TODAY}) - interval '11 months')::date`;
}

/** Zmaže súhrny staršie ako 13 mesiacov (lacné; volá sa pri otvorení stránky štatistík). */
export async function pruneStats() {
  await db.execute(
    sql`delete from page_stats_daily where day < ${TODAY} - make_interval(months => ${RETENTION_MONTHS})`,
  );
}

const num = (v: unknown) => Number(v ?? 0);

export async function getStats(period: Period): Promise<StatsData> {
  const from = since(period);
  const month = period === "12m";

  const [totalsRows, seriesRows, pages, works, langs, devices] = await Promise.all([
    db.execute<{ today: number; d7: number; d30: number; m12: number }>(sql`
      select
        coalesce(sum(views) filter (where day = ${TODAY}), 0)::int as today,
        coalesce(sum(views) filter (where day >= ${TODAY} - 6), 0)::int as d7,
        coalesce(sum(views) filter (where day >= ${TODAY} - 29), 0)::int as d30,
        coalesce(sum(views) filter (where day >= (date_trunc('month', ${TODAY}) - interval '11 months')::date), 0)::int as m12
      from page_stats_daily`),
    // generate_series zaručí aj dni/mesiace bez návštev (0)
    month
      ? db.execute<{ label: string; views: number }>(sql`
          select to_char(g, 'YYYY-MM') as label, coalesce(sum(s.views), 0)::int as views
          from generate_series(${from}::date, ${TODAY}, interval '1 month') g
          left join page_stats_daily s on date_trunc('month', s.day) = g
          group by g order by g`)
      : db.execute<{ label: string; views: number }>(sql`
          select to_char(g, 'YYYY-MM-DD') as label, coalesce(sum(s.views), 0)::int as views
          from generate_series(${from}::date, ${TODAY}, interval '1 day') g
          left join page_stats_daily s on s.day = g
          group by g order by g`),
    db.execute<{ path: string; views: number }>(sql`
      select path, sum(views)::int as views from page_stats_daily
      where day >= ${from} and work_id is null
      group by path order by views desc, path limit 10`),
    db.execute<{ work_id: number; name: string; views: number }>(sql`
      select s.work_id, w.name_sk as name, sum(s.views)::int as views
      from page_stats_daily s join works w on w.id = s.work_id
      where s.day >= ${from}
      group by s.work_id, w.name_sk order by views desc, s.work_id limit 10`),
    db.execute<{ key: string; views: number }>(sql`
      select lang as key, sum(views)::int as views from page_stats_daily
      where day >= ${from} group by lang order by views desc`),
    db.execute<{ key: string; views: number }>(sql`
      select device::text as key, sum(views)::int as views from page_stats_daily
      where day >= ${from} group by device order by views desc`),
  ]);

  const t = totalsRows[0];
  const series = seriesRows.map((r) => ({ label: r.label, views: num(r.views) }));
  return {
    totals: { today: num(t?.today), d7: num(t?.d7), d30: num(t?.d30), m12: num(t?.m12) },
    series,
    granularity: month ? "month" : "day",
    topPages: pages.map((r) => ({ path: r.path, views: num(r.views) })),
    topWorks: works.map((r) => ({ workId: num(r.work_id), name: r.name, views: num(r.views) })),
    langs: langs.map((r) => ({ key: r.key, views: num(r.views) })),
    devices: devices.map((r) => ({ key: r.key, views: num(r.views) })),
    total: series.reduce((s, p) => s + p.views, 0),
  };
}
