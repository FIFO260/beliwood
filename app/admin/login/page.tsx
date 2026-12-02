// ============================================================
// app/admin/login/page.tsx — prihlásenie do adminu (fáza 4)
// ============================================================
// Prihlásený → rovno do adminu. Inak jednoduchý formulár v strede
// (mobil: na celú šírku). Žiadne dekorácie — nástroj, nie prezentácia.
// ============================================================

import { redirect } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { currentAdmin } from "@/lib/auth/server";
import LoginForm from "@/components/admin/LoginForm";

export const metadata = { title: "Prihlásenie — BeliWood admin" };

export default async function LoginPage() {
  const admin = await currentAdmin();
  if (admin && admin.userId !== null) redirect(admin.mustChangePassword ? "/admin/zmena-hesla" : "/admin/diela");
  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10 text-ui">
      <div className="w-full max-w-sm">
        <p className="mb-10 text-ui-sm font-medium tracking-wide">{t.brand}</p>
        <h1 className="mb-8 text-ui-lg font-medium">{t.login.title}</h1>
        <LoginForm legacy={!!process.env.ADMIN_PASSWORD} />
      </div>
    </main>
  );
}
