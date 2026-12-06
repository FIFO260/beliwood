// ============================================================
// app/admin/page.tsx — vstup do adminu
// ============================================================
// Starý admin (jedna stránka s tabmi pre produkty, drevo, objednávky…)
// je preč; nový má sekcie Diela, Materiály, Domov a Účet. /admin len
// presmeruje na Diela — neprihlásený sa tam cez serverovú kontrolu
// dostane na /admin/login.
// ============================================================

import { redirect } from "next/navigation";

export default function AdminIndex() {
  redirect("/admin/diela");
}
