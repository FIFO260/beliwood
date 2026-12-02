// ============================================================
// lib/auth/guard.ts — strážca všetkých admin API (requireAdmin)
// ============================================================
// Každý admin endpoint začína:
//   const auth = await requireAdmin(req);
//   if (auth instanceof Response) return auth;   // 401 / 403
//
// Kontroly v tomto poradí:
//  1) ORIGIN (len pri zápisoch POST/PUT/PATCH/DELETE): požiadavka musí
//     prísť z tej istej stránky. Chráni pred tým, aby cudzí web poslal
//     formulár v mene prihláseného admina (CSRF). sameSite=strict cookie
//     chráni tiež — toto je druhá, nezávislá poistka.
//  2) SESSION z cookie (lib/auth/session.ts) → inak 401.
//  3) POVINNÁ ZMENA HESLA: účet zo skriptu musí najprv zmeniť heslo →
//     403, okrem samotnej zmeny hesla a odhlásenia.
//
// PRECHOD (Filip 2026-12-02): kým je nastavené ADMIN_PASSWORD, funguje
// aj starý spoločný login (cookie admin_token). Odstráni sa samostatným
// commitom, keď Filip potvrdí, že nový login funguje.
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { SESSION_COOKIE, cookieOptions, readSession, type SessionUser } from "./session";

export type AdminContext = SessionUser | LegacyAdmin;
/** starý spoločný login — bez používateľa (v histórii ako „—") */
export interface LegacyAdmin {
  sessionId: null;
  userId: null;
  username: "legacy";
  mustChangePassword: false;
}

const WRITE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Prišla požiadavka z tej istej stránky? (hlavička Origin = host) */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const json = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function requireAdmin(
  req: NextRequest,
  { allowMustChange = false }: { allowMustChange?: boolean } = {},
): Promise<AdminContext | NextResponse> {
  if (WRITE.has(req.method) && !sameOrigin(req)) {
    return json(403, "Požiadavka neprišla z tejto stránky.");
  }

  const session = await readSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (session) {
    if (session.mustChangePassword && !allowMustChange) {
      return json(403, "Najprv si zmeň heslo.");
    }
    return session;
  }

  // prechodne: starý spoločný login
  if (process.env.ADMIN_PASSWORD && (await isAdminAuthenticated())) {
    return { sessionId: null, userId: null, username: "legacy", mustChangePassword: false };
  }
  return json(401, "Nie si prihlásený.");
}

/**
 * Ak sa session práve predĺžila, obnoví cookie v odpovedi (posuvná
 * platnosť). Volať pred vrátením odpovede z endpointu.
 */
export function withRenewedCookie(res: NextResponse, ctx: AdminContext, req: NextRequest): NextResponse {
  if ("renewedUntil" in ctx && ctx.renewedUntil instanceof Date) {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (token) res.cookies.set(SESSION_COOKIE, token, cookieOptions(ctx.renewedUntil));
  }
  return res;
}
