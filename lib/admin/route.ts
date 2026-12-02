// ============================================================
// lib/admin/route.ts — spoločný obal pre admin endpointy
// ============================================================
// adminRoute(handler) zabezpečí, že KAŽDÝ endpoint:
//  1) najprv overí prihlásenie a pôvod (requireAdmin → 401/403),
//  2) chyby z validácie / databázy / obrázkov (RepoError, ImageError)
//     vráti ako zrozumiteľnú hlášku so správnym stavom,
//  3) neočakávanú chybu zaloguje a vráti všeobecné „niečo sa
//     pokazilo" (žiadne technické detaily von),
//  4) obnoví cookie, ak sa session práve predĺžila.
// revalidatePublic() prestavia verejné stránky po zmene obsahu.
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, withRenewedCookie, type AdminContext } from "@/lib/auth/guard";
import { deleteUploadedImage } from "@/lib/uploads";
import { RepoError } from "./repo";
import { ImageError } from "./image";
import { fail } from "./http";

type Handler<P> = (req: NextRequest, ctx: AdminContext, params: P) => Promise<NextResponse>;

export function adminRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: NextRequest, route: { params: Promise<P> }) => {
    const auth = await requireAdmin(req);
    if (auth instanceof NextResponse) return auth;
    try {
      const res = await handler(req, auth, await route.params);
      return withRenewedCookie(res, auth, req);
    } catch (e) {
      if (e instanceof RepoError || e instanceof ImageError) return fail(e.status, e.message);
      console.error(`[admin] ${req.method} ${req.nextUrl.pathname} zlyhal:`, e);
      return fail(500, "Niečo sa pokazilo. Skús to znova.");
    }
  };
}

/** Prestaví verejné stránky (nový obsah je hneď vidno). */
export function revalidatePublic() {
  revalidatePath("/", "layout");
}

/** Zmaže súbory AŽ po úspešnom zápise do DB (chyby len zaloguje). */
export async function deleteFiles(urls: (string | null | undefined)[]) {
  await Promise.all(urls.filter(Boolean).map((u) => deleteUploadedImage(u)));
}
