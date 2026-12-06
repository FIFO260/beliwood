// app/admin/(app)/ucet/page.tsx — účet (heslo, zariadenia, história, údržba)
import { requireAdminPage } from "@/lib/auth/server";
import AccountPanel from "@/components/admin/AccountPanel";

export const metadata = { title: "Účet — BeliWood admin" };

export default async function AdminAccountPage() {
  const admin = await requireAdminPage();
  return <AccountPanel username={admin.userId === null ? "spoločné heslo (starý login)" : admin.username} legacy={admin.userId === null} />;
}
