"use client";

// ============================================================
// components/admin/WorksList.tsx — zoznam diel v admine
// ============================================================
// Filip 2026-12-02: riadky s náhľadom (rýchlo sa prechádzajú na
// mobile): fotka, názov, [skupina] [rok], stav. Hore hľadanie podľa
// názvu, filter skupiny a stavu (archív je predvolene skrytý) a
// „Nové dielo" — založí koncept a hneď otvorí editor (najprv fotky).
// ============================================================

import { useMemo, useState } from "react";
import AdminThumb from "./AdminThumb";
import Link from "next/link";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { Button, Notice, api, inputClass } from "./ui";
import { plural } from "@/lib/plural";

export interface WorkRow {
  id: number;
  status: "draft" | "published" | "archived";
  group: "nabytok" | "doplnky" | "objekty" | "material";
  name: string;
  year: number | null;
  cover: string | null;
  photoCount: number;
}

export default function WorksList({ works }: { works: WorkRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string>("");
  const [status, setStatus] = useState<string>("active");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return works.filter(
      (w) =>
        (!needle || w.name.toLowerCase().includes(needle)) &&
        (!group || w.group === group) &&
        (status === "active" ? w.status !== "archived" : !status || w.status === status),
    );
  }, [works, q, group, status]);

  const create = async () => {
    setBusy(true);
    setError(null);
    const r = await api<{ id: number }>("/api/admin/works", { method: "POST", json: {} });
    if (!r.ok || !r.data) {
      setBusy(false);
      return setError(r.error ?? t.common.error);
    }
    router.push(`/admin/diela/${r.data.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-ui-lg font-medium">{t.works.title}</h1>
        <Button variant="primary" onClick={create} disabled={busy}>
          {busy ? t.works.creating : `+ ${t.works.new}`}
        </Button>
      </div>
      {error && (
        <div className="mt-4">
          <Notice kind="error">{error}</Notice>
        </div>
      )}

      {works.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.works.search} aria-label={t.works.search} className={inputClass} />
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={t.works.filterGroup} className={`${inputClass} appearance-none sm:w-40`}>
            <option value="">{t.works.filterGroup}: {t.works.all}</option>
            {(["nabytok", "doplnky", "objekty", "material"] as const).map((g) => (
              <option key={g} value={g}>
                {t.groups[g]}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t.works.filterStatus} className={`${inputClass} appearance-none sm:w-40`}>
            <option value="active">
              {t.status.published} + {t.status.draft}
            </option>
            <option value="published">{t.status.published}</option>
            <option value="draft">{t.status.draft}</option>
            <option value="archived">{t.status.archived}</option>
            <option value="">{t.works.all}</option>
          </select>
        </div>
      )}

      {works.length === 0 ? (
        <p className="mt-8 rounded-md border border-dashed border-line px-5 py-10 text-center text-muted">{t.works.empty}</p>
      ) : shown.length === 0 ? (
        <p className="mt-8 text-muted">{t.works.noMatch}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {shown.map((w) => (
            <li key={w.id}>
              <Link href={`/admin/diela/${w.id}`} className="flex min-h-20 items-center gap-4 py-3 transition-surface hover:bg-surface/60">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm bg-surface">
                  {w.cover && <AdminThumb src={w.cover} sizes="56px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${w.name ? "" : "text-muted"}`}>{w.name || t.works.untitled}</span>
                  <span className="mt-0.5 block text-ui-sm text-muted">
                    [{t.groups[w.group]}] [{w.year ?? t.works.noYear}] · {plural(t.works.photos, w.photoCount, "sk")}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-ui-sm ${
                    w.status === "published" ? "border-fg/40 text-fg" : "border-line text-muted"
                  }`}
                >
                  {t.status[w.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
