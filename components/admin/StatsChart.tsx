// ============================================================
// components/admin/StatsChart.tsx — stĺpcový graf zobrazení (server)
// ============================================================
// Bez knižnice: stĺpce sú obyčajné <div> s výškou v %, farba z tokenov
// (bg-fg). Pre čítačky obrazovky je graf skrytý a nahradí ho tabuľka
// (sr-only); sprístupnenie myšou/dotykom: každý stĺpec má title.
// Osi: vľavo max, dole prvý a posledný popis. Funguje bez JS.
// ============================================================

import t from "@/dictionaries/admin.sk.json";

type Point = { label: string; views: number };

const MONTHS = ["jan", "feb", "mar", "apr", "máj", "jún", "júl", "aug", "sep", "okt", "nov", "dec"];

/** „2026-12-08" → „8. 12.", „2026-12" → „dec 2026" */
function pretty(label: string, granularity: "day" | "month") {
  const [y, m, d] = label.split("-").map(Number);
  return granularity === "month" ? `${MONTHS[m - 1]} ${y}` : `${d}. ${m}.`;
}

export default function StatsChart({ series, granularity }: { series: Point[]; granularity: "day" | "month" }) {
  const max = Math.max(1, ...series.map((p) => p.views));
  const caption = granularity === "month" ? t.stats.chartMonth : t.stats.chartDay;
  return (
    <figure className="mt-4">
      <div className="flex h-44 items-stretch gap-3" aria-hidden="true">
        <span className="w-8 shrink-0 text-right text-ui-sm text-muted tabular-nums">{max}</span>
        <div className="flex flex-1 items-end gap-[3px] border-b border-line">
          {series.map((p) => (
            <div
              key={p.label}
              title={`${pretty(p.label, granularity)}: ${p.views}`}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              {/* aj nulový deň má 1 px čiaru, aby bolo vidno, že dáta existujú */}
              <div
                className={p.views > 0 ? "w-full bg-fg" : "w-full bg-line"}
                style={{ height: p.views > 0 ? `${Math.max(2, (p.views / max) * 100)}%` : "1px" }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-11 text-ui-sm text-muted" aria-hidden="true">
        <span>{pretty(series[0].label, granularity)}</span>
        <span>{pretty(series[series.length - 1].label, granularity)}</span>
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{granularity === "month" ? "Mesiac" : "Deň"}</th>
            <th scope="col">{t.stats.views}</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.label}>
              <th scope="row">{pretty(p.label, granularity)}</th>
              <td>{p.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
