// ============================================================
// lib/uploads.ts — vymazanie nahraného obrázka zo servera
// ============================================================
// Keď sa produkt/drevo/portfólio položka vymaže, alebo sa jej
// obrázok nahradí novým, starý súbor by inak navždy zostal
// v public/uploads (alebo v Blobe) ako "sirota" — nikým
// nereferencovaný, ale zaberajúci miesto na disku.
//
// Táto funkcia sa POKÚSI starý obrázok zmazať. Ak to zlyhá
// (napr. súbor už neexistuje), len to zaloguje a nepreruší
// hlavnú operáciu — zmazanie/úprava záznamu v DB je dôležitejšia
// než upratanie súboru, tá už prebehla predtým, než sa toto zavolá.

import { unlink } from "fs/promises";
import path from "path";

// ── Oddelené úložisko podľa prostredia (Filip 2026-12-02, 2026-12-06, 2026-12-07) ──
// Lokálny vývoj, preview aj produkcia zdieľajú JEDEN Vercel Blob store.
// Každé prostredie má preto vlastnú predponu:
//   next dev                                  → dev/uploads/…
//   Vercel preview                            → preview/uploads/…
//   Vercel produkcia (VERCEL=1 + VERCEL_ENV=production + NODE_ENV=production)
//                                             → uploads/…  (koreň)
// Zápis aj mazanie fungujú LEN v rámci predpony aktuálneho prostredia.
//
// PREČO TAK PRÍSNE (2026-12-07): produkčný súbor uploads/1795862626632-…
// (fotka diela #1) zmizol. Dev databáza je kópia produkcie, takže dev aj
// preview riadky ukazujú na PRODUKČNÉ súbory v koreni. Do 2026-12-06 11:29
// (commit 9cc6c08) mal preview predponu "" ako produkcia — preview nasadenie
// staršieho kódu nad dev databázou by pri mazaní diela zmazalo produkčný
// súbor. Preto:
//  - koreň len keď to naozaj je produkcia na Verceli (všetky tri premenné);
//    lokálny `next start` s VERCEL_ENV=production z `vercel env pull` NIE,
//  - čokoľvek neznáme → dev/ (radšej testovací priečinok než produkčný),
//  - a navyše deleteFiles (lib/admin/route.ts) nikdy nezmaže súbor, na
//    ktorý ešte ukazuje NIEKTORÝ riadok v databáze (lib/admin/repo.ts).
export interface BlobEnv {
  NODE_ENV?: string;
  VERCEL?: string;
  VERCEL_ENV?: string;
}

export function uploadPrefixFor(env: BlobEnv): string {
  if (env.NODE_ENV === "development") return "dev/";
  if (env.VERCEL === "1" && env.VERCEL_ENV === "production" && env.NODE_ENV === "production") return "";
  if (env.VERCEL === "1" && env.VERCEL_ENV === "preview") return "preview/";
  return "dev/";
}
export const UPLOAD_PREFIX = uploadPrefixFor(process.env);
export const BLOB_DIR = `${UPLOAD_PREFIX}uploads/`;

/**
 * Patrí Blob adresa do priečinka daného prostredia? Jediné rozhodnutie pre
 * zápis aj mazanie (čistá funkcia → jednotkový test lib/uploads.test.ts).
 * Produkčný koreň „uploads/…" vyhovie LEN v produkcii; „dev/uploads/…"
 * a „preview/uploads/…" len vo svojom prostredí. Iné cesty (napr.
 * „uploads/../x", „dev/uploads/a/b") ani cudzie hosty nikdy.
 */
export function blobBelongsTo(url: string, env: BlobEnv): boolean {
  // „..“ (aj zakódované %2e) odmietnuť na SUROVEJ adrese: new URL() ich
  // znormalizuje, ale del() dostane pôvodný reťazec
  if (url.includes("..") || /%2e/i.test(url)) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".public.blob.vercel-storage.com")) return false;
  const dir = `${uploadPrefixFor(env)}uploads/`;
  const p = parsed.pathname.replace(/^\//, "");
  // presne „<predpona>uploads/<súbor>" — žiadne podpriečinky ani „..“
  return p.startsWith(dir) && /^[\w.-]+$/.test(p.slice(dir.length));
}

/** Patrí Blob adresa do priečinka aktuálneho prostredia? */
export const isOwnBlob = (url: string) => blobBelongsTo(url, process.env);

/** Naša nahraná adresa (lokálne /uploads/… alebo Blob tohto prostredia)? */
export const isOwnUpload = (url: string) => /^\/uploads\/[\w.-]+$/.test(url) || isOwnBlob(url);

/** Cesta v Blobe pre nový súbor, napr. „dev/uploads/1733…-x1y2.jpg" alebo „preview/uploads/…". */
export const blobPath = (filename: string) => `${BLOB_DIR}${filename}`;

export async function deleteUploadedImage(url: string | null | undefined): Promise<void> {
  if (!url) return;

  try {
    if (url.startsWith("/uploads/")) {
      // Lokálne úložisko (dev) — zmaž súbor z public/uploads.
      // path.basename() odstráni akékoľvek "../" pokusy o path traversal,
      // takže sa nedá zmazať nič mimo priečinka uploads.
      const filename = path.basename(url);
      await unlink(path.join(process.cwd(), "public", "uploads", filename));
    } else if (isOwnBlob(url)) {
      // Vercel Blob — len súbor TOHTO prostredia (blobBelongsTo vyššie).
      // Ak prístup k Blobu nie je nastavený, del() zlyhá — chytíme to nižšie.
      const { del } = await import("@vercel/blob");
      await del(url);
    } else {
      // Externé URL a súbory INÉHO prostredia (dev / preview / produkcia) sa
      // nemažú — nie sú naše, alebo patria druhému prostrediu.
      console.warn(`[uploads] nemažem ${url} — nepatrí do ${BLOB_DIR} tohto prostredia`);
    }
  } catch (e) {
    console.error(`Vymazanie starého obrázka zlyhalo (${url}), pokračujem ďalej:`, e);
  }
}
