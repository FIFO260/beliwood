// ============================================================
// app/admin/(app)/layout.tsx — chránená časť adminu
// ============================================================
// (app) je „skupina" — v adrese sa neobjaví (/admin/diela, nie
// /admin/(app)/diela). Všetky stránky v nej prejdú serverovou
// kontrolou prihlásenia (lib/auth/server.ts) ešte pred vykreslením.
// ============================================================

import { requireAdminPage } from "@/lib/auth/server";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return <AdminShell legacy={admin.userId === null}>{children}</AdminShell>;
}
