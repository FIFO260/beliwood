// app/admin/(app)/statistiky/page.tsx — štatistiky návštev (fáza 5)
// Len súhrnné počty zobrazení (tabuľka page_stats_daily); obdobie ide
// z adresy (?obdobie=7d|30d|12m), takže prepínač funguje aj bez JS.
import Link from "next/link";
import t from "@/dictionaries/admin.sk.json";
import StatsChart from "@/components/admin/StatsChart";
import { getStats, parsePeriod, pruneStats, PERIODS, type Period } from "@/lib/stats/queries";

export const metadata = { title: "Štatistiky — BeliWood admin" };
// údaje sa menia stále — nikdy nie z cache
export const dynamic = "force-dynamic";

const PERIOD_LABEL: Record<Period, string> = { "7d": t.stats.p7d, "30d": t.stats.p30d, "12m": t.stats.p12m };
const nf = new Intl.NumberFormat("sk-SK");

/** Cesta → čitateľný názov („/materialy/dub-bahenny" → „Materiál: dub-bahenny"). */
function pageName(path: string): string {
  const known = (t.stats.page as Record<string, string>)[path];
  if (known) return known;
  if (path.startsWith("/materialy/")) return `${t.stats.materialPrefix}: ${path.slice("/materialy/".length)}`;
  return path;
}

/** Vodorovné pásiky s podielom — pre jazyky a zariadenia. */
function Shares({ rows, label }: { rows: { key: string; views: number }[]; label: (k: string) => string }) {
  const sum = rows.reduce((s, r) => s + r.views, 0) || 1;
  return (
    <ul className="mt-3 space-y-3">
      {rows.map((r) => {
        const pct = Math.round((r.views / sum) * 100);
        return (
          <li key={r.key}>
            <div className="flex justify-between text-ui-sm">
              <span>{label(r.key)}</span>
              <span className="text-muted tabular-nums">
                {nf.format(r.views)} · {pct} %
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-line" aria-hidden="true">
              <div className="h-full bg-fg" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function AdminStatsPage({ searchParams }: { searchParams: Promise<{ obdobie?: string }> }) {
  const period = parsePeriod((await searchParams).obdobie);
  // staršie ako 13 mesiacov sa maže pri otvorení (lacné, bez cronu)
  await pruneStats().catch((e) => console.error("[stats] prune:", e instanceof Error ? e.message : e));
  const s = await getStats(period);

  const totals = [
    { label: t.stats.today, v: s.totals.today },
    { label: t.stats.last7, v: s.totals.d7 },
    { label: t.stats.last30, v: s.totals.d30 },
    { label: t.stats.last12m, v: s.totals.m12 },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-ui-lg font-medium">{t.stats.title}</h1>
      <p className="mt-2 max-w-prose text-ui-sm text-muted">{t.stats.hint}</p>

      <dl className="mt-6 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
        {totals.map((x) => (
          <div key={x.label} className="bg-canvas p-4">
            <dt className="text-ui-sm text-muted">{x.label}</dt>
            <dd className="mt-1 text-ui-lg font-medium tabular-nums">{nf.format(x.v)}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label={t.stats.periodsLabel} className="mt-8 flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p}
            href={`/admin/statistiky?obdobie=${p}`}
            aria-current={p === period ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full border px-5 text-ui-sm transition-surface ${
              p === period ? "border-fg bg-surface text-fg" : "border-line text-muted hover:text-fg"
            }`}
          >
            {PERIOD_LABEL[p]}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="chart-h" className="mt-6">
        <h2 id="chart-h" className="font-medium">
          {t.stats.chartTitle} <span className="text-muted tabular-nums">· {nf.format(s.total)}</span>
        </h2>
        {s.total === 0 ? (
          <p className="mt-3 text-ui-sm text-muted">{t.stats.empty}</p>
        ) : (
          <StatsChart series={s.series} granularity={s.granularity} />
        )}
      </section>

      {s.total > 0 && (
        <>
          <div className="mt-10 grid gap-10 border-t border-line pt-8 md:grid-cols-2">
            <section aria-labelledby="pg-h">
              <h2 id="pg-h" className="font-medium">
                {t.stats.topPages}
              </h2>
              <ol className="mt-3 divide-y divide-line border-y border-line text-ui-sm">
                {s.topPages.map((p) => (
                  <li key={p.path} className="flex justify-between gap-3 py-2.5">
                    <span className="min-w-0 truncate">{pageName(p.path)}</span>
                    <span className="text-muted tabular-nums">{nf.format(p.views)}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="wk-h">
              <h2 id="wk-h" className="font-medium">
                {t.stats.topWorks}
              </h2>
              {s.topWorks.length === 0 ? (
                <p className="mt-3 text-ui-sm text-muted">{t.stats.empty}</p>
              ) : (
                <ol className="mt-3 divide-y divide-line border-y border-line text-ui-sm">
                  {s.topWorks.map((w) => (
                    <li key={w.workId} className="flex justify-between gap-3 py-2.5">
                      <Link href={`/admin/diela/${w.workId}`} className="min-w-0 truncate underline-offset-4 hover:underline">
                        {w.name}
                      </Link>
                      <span className="text-muted tabular-nums">{nf.format(w.views)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <div className="mt-10 grid gap-10 border-t border-line pt-8 md:grid-cols-2">
            <section aria-labelledby="lg-h">
              <h2 id="lg-h" className="font-medium">
                {t.stats.langs}
              </h2>
              <Shares rows={s.langs} label={(k) => k.toUpperCase()} />
            </section>
            <section aria-labelledby="dv-h">
              <h2 id="dv-h" className="font-medium">
                {t.stats.devices}
              </h2>
              <Shares rows={s.devices} label={(k) => (t.stats.device as Record<string, string>)[k] ?? k} />
            </section>
          </div>
        </>
      )}

      <p className="mt-10 border-t border-line pt-4 pb-6 text-ui-sm text-muted">{t.stats.notCounting}</p>
    </div>
  );
}
