"use client";

// ============================================================
// components/admin/AccountPanel.tsx — Účet
// ============================================================
// Filip 2026-12-02: zmena vlastného hesla · zariadenia, kde som
// prihlásený (+ „Odhlásiť všade" pri stratenom mobile) · história
// zmien (90 dní) · údržba: nájsť a zmazať nepoužité súbory v úložisku
// (len po potvrdení; len súbory tohto prostredia — dev/ vs produkcia).
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import PasswordForm from "./PasswordForm";
import NoStatsToggle from "./NoStatsToggle";
import { Button, Notice, api } from "./ui";

type Session = { id: string; userAgent: string | null; lastSeenAt: string; current: boolean };
type Activity = { id: number; action: keyof typeof t.account.actions; entity: keyof typeof t.account.entities; label: string | null; createdAt: string; username: string | null };
type Orphan = { url: string; size: number };

const when = (iso: string) => new Date(iso).toLocaleString("sk-SK", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} kB`);

export default function AccountPanel({ username }: { username: string }) {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const [orphans, setOrphans] = useState<{ list: Orphan[]; total: number } | null>(null);
  const [msg, setMsg] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // reload++ = načítaj znova (po odhlásení zariadenia a pod.)
  const [reload, setReload] = useState(0);
  const load = useCallback(() => setReload((n) => n + 1), []);
  useEffect(() => {
    let alive = true;
    Promise.all([api<{ sessions: Session[] }>("/api/admin/account/sessions"), api<{ activity: Activity[] }>("/api/admin/activity")]).then(
      ([s, a]) => {
        if (!alive) return;
        // Pri chybe (napr. výpadok databázy) vráti api() v `data` telo chyby
        // ({ error }) — bez kontroly `ok` by sa zoznam zariadení nastavil na
        // undefined a stránka by spadla na .map (Filip 2026-12-07, Robot).
        if (s.ok && s.data) setSessions(s.data.sessions ?? []);
        setActivity(a.ok ? (a.data?.activity ?? []) : []);
        if (!s.ok || !a.ok) setMsg({ kind: "error", text: s.error ?? a.error ?? t.common.error });
      },
    );
    return () => {
      alive = false;
    };
  }, [reload]);

  const logout = async () => {
    await api("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };
  const signOut = async (body: { id?: string; all?: boolean }) => {
    const r = await api("/api/admin/account/sessions", { method: "DELETE", json: body });
    if (!r.ok) setMsg({ kind: "error", text: r.error ?? t.common.error });
    load();
  };
  const findOrphans = async () => {
    setBusy(true);
    const r = await api<{ orphans: Orphan[]; totalBytes: number }>("/api/admin/maintenance/orphans");
    setBusy(false);
    if (!r.ok || !r.data) return setMsg({ kind: "error", text: r.error ?? t.common.error });
    setOrphans({ list: r.data.orphans, total: r.data.totalBytes });
  };
  const deleteOrphans = async () => {
    if (!orphans?.list.length) return;
    if (!window.confirm(t.account.orphansConfirm.replace("{n}", String(orphans.list.length)))) return;
    setBusy(true);
    const r = await api<{ deleted: number }>("/api/admin/maintenance/orphans", { method: "DELETE", json: { urls: orphans.list.map((o) => o.url) } });
    setBusy(false);
    if (!r.ok || !r.data) return setMsg({ kind: "error", text: r.error ?? t.common.error });
    setMsg({ kind: "info", text: t.account.orphansDeleted.replace("{n}", String(r.data.deleted)) });
    setOrphans(null);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-ui-lg font-medium">{t.account.title}</h1>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {t.account.signedInAs} <span className="text-fg">{username}</span>
        </p>
        <Button onClick={logout}>{t.account.logout}</Button>
      </div>
      {msg && (
        <div className="mt-4" aria-live="polite">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}

      <section aria-labelledby="pw-h" className="mt-10 border-t border-line pt-8">
        <h2 id="pw-h" className="mb-5 font-medium">
          {t.account.passwordTitle}
        </h2>
        <div className="max-w-sm">
          <PasswordForm />
        </div>
      </section>

      <section aria-labelledby="dev-h" className="mt-10 border-t border-line pt-8">
        <h2 id="dev-h" className="font-medium">
          {t.account.sessionsTitle}
        </h2>
        <p className="mt-1 mb-4 text-ui-sm text-muted">{t.account.sessionsHint}</p>
        <ul className="divide-y divide-line border-y border-line">
          {sessions.map((s) => (
            <li key={s.id} className="flex min-h-16 items-center justify-between gap-3 py-2">
              <span>
                <span className="block">
                  {s.userAgent ?? "—"}
                  {s.current && <span className="text-muted"> · {t.account.thisDevice}</span>}
                </span>
                <span className="text-ui-sm text-muted">
                  {t.account.lastUsed} {when(s.lastSeenAt)}
                </span>
              </span>
              {!s.current && (
                <Button className="min-h-11 px-4" onClick={() => signOut({ id: s.id })}>
                  {t.account.signOutDevice}
                </Button>
              )}
            </li>
          ))}
        </ul>
        {sessions.length > 1 && (
          <Button variant="danger" className="mt-4" onClick={() => signOut({ all: true })}>
            {t.account.signOutAll}
          </Button>
        )}
      </section>

      <section aria-labelledby="act-h" className="mt-10 border-t border-line pt-8">
        <h2 id="act-h" className="font-medium">
          {t.account.activityTitle}
        </h2>
        <p className="mt-1 mb-4 text-ui-sm text-muted">{t.account.activityHint}</p>
        {activity === null ? (
          <p className="text-ui-sm text-muted">{t.common.loading}</p>
        ) : activity.length === 0 ? (
          <p className="text-ui-sm text-muted">{t.account.activityEmpty}</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line text-ui-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-3 py-2.5">
                <span className="text-muted tabular-nums">{when(a.createdAt)}</span>
                <span>
                  {a.username ?? "—"} {t.account.actions[a.action] ?? a.action} {t.account.entities[a.entity] ?? a.entity}
                  {a.label ? ` „${a.label}“` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <NoStatsToggle />

      <section aria-labelledby="mnt-h" className="mt-10 border-t border-line pt-8 pb-6">
        <h2 id="mnt-h" className="mb-4 font-medium">
          {t.account.maintenanceTitle}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={findOrphans}>
            {t.account.orphansFind}
          </Button>
          {orphans && orphans.list.length > 0 && (
            <Button variant="danger" disabled={busy} onClick={deleteOrphans}>
              {t.account.orphansDelete}
            </Button>
          )}
        </div>
        {orphans && (
          <p className="mt-3 text-ui-sm text-muted" role="status">
            {orphans.list.length === 0
              ? t.account.orphansNone
              : t.account.orphansFound.replace("{n}", String(orphans.list.length)).replace("{size}", kb(orphans.total))}
          </p>
        )}
      </section>
    </div>
  );
}
