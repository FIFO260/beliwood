// ============================================================
// app/admin/zmena-hesla/page.tsx — povinná zmena hesla
// ============================================================
// Účet vytvorený skriptom (npm run admin:user) má dočasné heslo; kým
// si ho nezmení, všetky admin API vracajú 403 a stránky presmerujú sem.
// ============================================================

import { redirect } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { currentAdmin } from "@/lib/auth/server";
import PasswordForm from "@/components/admin/PasswordForm";

export const metadata = { title: "Zmena hesla — BeliWood admin" };

export default async function ForcedPasswordPage() {
  const admin = await currentAdmin();
  if (!admin || admin.userId === null) redirect("/admin/login");
  if (!admin.mustChangePassword) redirect("/admin/diela");
  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10 text-ui">
      <div className="w-full max-w-sm">
        <p className="mb-10 text-ui-sm font-medium tracking-wide">{t.brand}</p>
        <h1 className="mb-3 text-ui-lg font-medium">{t.passwordChange.title}</h1>
        <p className="mb-8 text-muted">{t.passwordChange.forced}</p>
        <PasswordForm forced />
      </div>
    </main>
  );
}
