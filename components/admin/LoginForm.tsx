"use client";

// ============================================================
// components/admin/LoginForm.tsx — prihlásenie (meno + heslo)
// ============================================================
// Po úspechu: ak účet musí zmeniť heslo → /admin/zmena-hesla, inak
// /admin/diela. Chyba sa oznámi čítačke (Notice role=alert) a fokus
// sa vráti do poľa hesla. autocomplete pomáha správcovi hesiel v mobile.
// ============================================================

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { Button, Field, Notice, api } from "./ui";

export default function LoginForm({ legacy = false }: { legacy?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const r = await api<{ mustChangePassword: boolean }>(
      "/api/admin/auth/login",
      {
        method: "POST",
        json: {
          username: form.get("username"),
          password: form.get("password"),
        },
      },
    );
    setBusy(false);
    if (!r.ok || !r.data) {
      setError(r.error ?? t.login.error);
      passRef.current?.focus();
      passRef.current?.select();
      return;
    }
    router.replace(
      r.data.mustChangePassword ? "/admin/zmena-hesla" : "/admin/diela",
    );
    router.refresh();
  };

  // PRECHODNE (Filip 2026-12-02): starý spoločný login, kým sa nový
  // neoverí na preview / produkcii — aby sa nikto nezamkol von.
  // Ukáže sa len kým je nastavené ADMIN_PASSWORD; potom sa zmaže.
  const submitLegacy = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await api("/api/admin/login", {
      method: "POST",
      json: { password: new FormData(e.currentTarget).get("password") },
    });
    setBusy(false);
    if (!r.ok) return setError(r.error ?? t.login.error);
    router.replace("/admin/diela");
    router.refresh();
  };

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field
          label={t.login.username}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          required
        />
        <Field
          ref={passRef}
          label={t.login.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {error && <Notice kind="error">{error}</Notice>}
        <Button
          type="submit"
          variant="primary"
          disabled={busy}
          className="mt-2 w-full"
        >
          {busy ? t.login.busy : t.login.submit}
        </Button>
      </form>
      {legacy && (
        <details className="mt-10 border-t border-line pt-6 text-ui-sm">
          <summary className="min-h-11 cursor-pointer py-2 text-muted hover:text-fg">
            {t.login.legacy}
          </summary>
          <p className="mt-2 mb-4 text-muted">{t.login.legacyHint}</p>
          <form
            onSubmit={submitLegacy}
            className="flex flex-col gap-4"
            noValidate
          >
            <Field
              label={t.login.password}
              name="password"
              type="password"
              autoComplete="off"
              required
            />
            <Button type="submit" disabled={busy} className="w-full">
              {t.login.legacySubmit}
            </Button>
          </form>
        </details>
      )}
    </>
  );
}
