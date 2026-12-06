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

export default function LoginForm() {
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

  return (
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
  );
}
