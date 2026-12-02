"use client";

// ============================================================
// components/admin/PasswordForm.tsx — zmena vlastného hesla
// ============================================================
// Použitie: /admin/zmena-hesla (povinná pri prvom prihlásení) aj
// v Účte. Kontrola dĺžky a zhody už v prehliadači (rýchla odozva),
// skutočnú kontrolu robí server (/api/admin/account/password).
// Po úspechu: povinná zmena → pokračuje do adminu; v Účte → hlásenie.
// ============================================================

import { useState } from "react";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { Button, Field, Notice, api } from "./ui";

const MIN = 12;

export default function PasswordForm({ forced = false }: { forced?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const current = String(f.get("current") ?? "");
    const next = String(f.get("next") ?? "");
    if (next.length < MIN) return setError(`Nové heslo musí mať aspoň ${MIN} znakov.`);
    if (next !== f.get("repeat")) return setError(t.passwordChange.mismatch);
    setBusy(true);
    setError(null);
    const r = await api("/api/admin/account/password", { method: "POST", json: { current, next } });
    setBusy(false);
    if (!r.ok) return setError(r.error ?? t.common.error);
    formEl.reset();
    if (forced) {
      router.replace("/admin/diela");
      router.refresh();
    } else setDone(true);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Field label={t.passwordChange.current} name="current" type="password" autoComplete="current-password" required />
      <Field label={t.passwordChange.next} name="next" type="password" autoComplete="new-password" hint={t.passwordChange.nextHint} minLength={MIN} required />
      <Field label={t.passwordChange.repeat} name="repeat" type="password" autoComplete="new-password" minLength={MIN} required />
      {error && <Notice kind="error">{error}</Notice>}
      {done && <Notice>{t.passwordChange.done}</Notice>}
      <Button type="submit" variant="primary" disabled={busy} className="mt-2 w-full sm:w-auto">
        {busy ? t.passwordChange.busy : t.passwordChange.submit}
      </Button>
    </form>
  );
}
