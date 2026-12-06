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
import { RepoError, allReferencedUrls } from "./repo";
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

/**
 * Zmaže súbory AŽ po úspešnom zápise do DB (chyby len zaloguje).
 *
 * POISTKA (2026-12-07): súbor, na ktorý v databáze ešte ukazuje NIEKTORÝ
 * riadok (iné dielo, materiál, stará tabuľka products / portfolio_items /
 * wood_products, domov), sa nezmaže. Jeden súbor môže patriť viacerým
 * riadkom — napr. presunutá fotka v `works` aj v starej `products`, alebo
 * riadok skopírovaný z produkcie do dev databázy. Volá sa po zápise do DB,
 * takže odstránený riadok sa už nepočíta. Mazanie len v rámci predpony
 * prostredia rieši ďalej deleteUploadedImage (lib/uploads.ts).
 */
export async function deleteFiles(urls: (string | null | undefined)[]) {
  const wanted = [...new Set(urls.filter((u): u is string => !!u))];
  if (!wanted.length) return;
  let stillUsed: Set<string>;
  try {
    stillUsed = await allReferencedUrls();
  } catch (e) {
    // bez istoty, že súbor nikto nepoužíva, radšej nemazať nič
    console.error("[admin] kontrola použitia súborov zlyhala, nič nemažem:", e);
    return;
  }
  const free = wanted.filter((u) => !stillUsed.has(u));
  for (const u of wanted) if (stillUsed.has(u)) console.warn(`[admin] nemažem ${u} — ešte ho používa iný záznam`);
  await Promise.all(free.map((u) => deleteUploadedImage(u)));
}
