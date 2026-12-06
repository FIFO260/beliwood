// ============================================================
// components/admin/ui.tsx — základné prvky formulárov adminu
// ============================================================
// Jedna slovná zásoba pre celý admin (Operate mode: rovnaké tlačidlo
// „Uložiť" všade, rovnaké polia):
//  - Field: popis NAD poľom (vždy viditeľný, nie len placeholder),
//    voliteľná nápoveda a chyba pod poľom; 16 px text a výška 48 px
//    (mobil nezväčšuje stránku, prst trafí),
//  - Button: pilulka; „primary" = plná (hlavná akcia), „secondary" =
//    obrys, „danger" = obrys s výraznou farbou textu (mazanie),
//  - Notice: hlásenie s role="status" / "alert" (čítačka ho prečíta).
// Farby len z tokenov (DESIGN.md); chyba používa --accent-text
// (tehlová, kontrast 5,9 : 1), nie predvolenú červenú.
// ============================================================

import { forwardRef, useId } from "react";

export const inputClass =
  "block h-12 w-full rounded-md border border-line bg-surface px-4 text-ui text-fg placeholder:text-muted transition-surface hover:border-fg/40 disabled:opacity-50";

export const Field = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null }
>(function Field({ label, hint, error, className = "", ...rest }, ref) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-ui-sm text-muted">
        {label}
      </label>
      <input ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={inputClass} {...rest} />
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-ui-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-2 text-ui-sm text-accent-text">
          {error}
        </p>
      )}
    </div>
  );
});

type Variant = "primary" | "secondary" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-fg text-canvas hover:bg-fg/85",
  secondary: "border border-line text-fg hover:border-fg",
  danger: "border border-accent-text/60 text-accent-text hover:border-accent-text",
};

export function Button({
  variant = "secondary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-ui font-medium transition-surface disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "error"; children: React.ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-md border px-4 py-3 text-ui-sm ${kind === "error" ? "border-accent-text/50 text-accent-text" : "border-line text-muted"}`}
    >
      {children}
    </p>
  );
}

/** fetch na admin API s JSON telom; vráti { ok, data, error } (nikdy nevyhodí). */
export async function api<T = unknown>(
  url: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<{ ok: boolean; status: number; data: T | null; error: string | null }> {
  const { json, ...rest } = init;
  try {
    const res = await fetch(url, {
      ...rest,
      headers: json !== undefined ? { "Content-Type": "application/json", ...(rest.headers ?? {}) } : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    return { ok: res.ok, status: res.status, data, error: res.ok ? null : (data?.error ?? null) };
  } catch {
    return { ok: false, status: 0, data: null, error: null };
  }
}

