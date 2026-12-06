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

// ── Oddelené úložisko podľa prostredia (Filip 2026-12-02, 2026-12-06) ──
// Lokálny vývoj, preview aj produkcia zdieľajú JEDEN Vercel Blob store.
// Každé prostredie má preto vlastnú predponu:
//   next dev                       → dev/uploads/…
//   Vercel preview (VERCEL_ENV)    → preview/uploads/…
//   Vercel produkcia               → uploads/…  (koreň, ako doteraz)
// Mazanie aj „Vyčistiť nepoužité súbory" fungujú LEN v rámci aktuálnej
// predpony — preview teda nikdy nezmaže súbor produkcie a naopak.
//
// POISTKA: do koreňa (produkcia) sa píše LEN pri VERCEL_ENV === "production".
// Čokoľvek neznáme (napr. lokálny `next start` bez VERCEL_ENV) ide do dev/
// — radšej omylom do testovacieho priečinka než do produkčného.
export function uploadPrefixFor(env: { NODE_ENV?: string; VERCEL_ENV?: string }): string {
  if (env.NODE_ENV === "development") return "dev/";
  if (env.VERCEL_ENV === "production") return "";
  if (env.VERCEL_ENV === "preview") return "preview/";
  return "dev/";
}
export const UPLOAD_PREFIX = uploadPrefixFor(process.env);
export const BLOB_DIR = `${UPLOAD_PREFIX}uploads/`;

/** Patrí Blob adresa do priečinka aktuálneho prostredia? */
export function isOwnBlob(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    if (!hostname.endsWith(".blob.vercel-storage.com")) return false;
    const p = pathname.replace(/^\//, "");
    // produkcia: „uploads/…", ale nie „dev/uploads/…" ani „preview/uploads/…"
    return p.startsWith(BLOB_DIR);
  } catch {
    return false;
  }
}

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
      // Vercel Blob (produkcia) — zmaž cez ich SDK.
      // Ak token nie je nastavený, del() zlyhá — chytíme to nižšie.
      const { del } = await import("@vercel/blob");
      await del(url);
    }
    // Externé URL a súbory INÉHO prostredia (dev / preview / produkcia) sa
    // nemažú — nie sú naše, alebo patria druhému prostrediu.
  } catch (e) {
    console.error(`Vymazanie starého obrázka zlyhalo (${url}), pokračujem ďalej:`, e);
  }
}
