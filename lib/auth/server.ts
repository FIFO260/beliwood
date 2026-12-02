// ============================================================
// lib/auth/server.ts — kto je prihlásený (pre serverové stránky adminu)
// ============================================================
// Stránky adminu sa vykresľujú na serveri; ešte PRED vykreslením tu
// zistíme session z cookie. Neprihlásený návštevník dostane
// presmerovanie na /admin/login — obsah adminu (ani zoznam diel)
// sa mu vôbec neodošle. Predtým admin len skúšal GET na API v
// prehliadači (review: chýbala serverová kontrola).
// Predĺženie session (nová cookie) robia API odpovede, nie stránky —
// serverová stránka cookie nastaviť nemôže (Next.js).
// ============================================================

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { SESSION_COOKIE, readSession } from "./session";
import type { AdminContext } from "./guard";

export async function currentAdmin(): Promise<AdminContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const s = await readSession(token);
      if (s) return s;
    } catch (e) {
      // napr. tabuľky ešte neexistujú (pred migráciou) → ako neprihlásený
      console.error("[auth] čítanie session zlyhalo:", e instanceof Error ? e.message : e);
    }
  }
  // prechodne: starý spoločný login (kým Filip nepotvrdí nový)
  if (process.env.ADMIN_PASSWORD && (await isAdminAuthenticated())) {
    return { sessionId: null, userId: null, username: "legacy", mustChangePassword: false };
  }
  return null;
}

/** Pre stránky v (app): neprihlásený → login, povinná zmena hesla → zmena. */
export async function requireAdminPage(): Promise<AdminContext> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  if (admin.mustChangePassword) redirect("/admin/zmena-hesla");
  return admin;
}
