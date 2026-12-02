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

// ── Oddelené úložisko pre vývoj (Filip 2026-12-02) ───────────────
// Lokálny vývoj, preview aj produkcia dnes zdieľajú JEDEN Vercel Blob
// store. Aby sa testovacie fotky z `next dev` nikdy nezmiešali so
// skutočnými, idú pod predponu „dev/": dev/uploads/… vs uploads/….
// Mazanie funguje LEN v rámci aktuálnej predpony — vývoj teda nikdy
// nezmaže súbor produkcie a naopak.
export const UPLOAD_PREFIX = process.env.NODE_ENV === "development" ? "dev/" : "";
export const BLOB_DIR = `${UPLOAD_PREFIX}uploads/`;

/** Patrí Blob adresa do priečinka aktuálneho prostredia? */
export function isOwnBlob(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    if (!hostname.endsWith(".blob.vercel-storage.com")) return false;
    const p = pathname.replace(/^\//, "");
    // produkcia: „uploads/…", ale nie „dev/uploads/…"
    return p.startsWith(BLOB_DIR);
  } catch {
    return false;
  }
}

/** Naša nahraná adresa (lokálne /uploads/… alebo Blob tohto prostredia)? */
export const isOwnUpload = (url: string) => /^\/uploads\/[\w.-]+$/.test(url) || isOwnBlob(url);

/** Cesta v Blobe pre nový súbor, napr. „dev/uploads/1733…-x1y2.jpg". */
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
    // Externé URL a súbory INÉHO prostredia (dev ↔ produkcia) sa
    // nemažú — nie sú naše, alebo patria druhému prostrediu.
  } catch (e) {
    console.error(`Vymazanie starého obrázka zlyhalo (${url}), pokračujem ďalej:`, e);
  }
}
