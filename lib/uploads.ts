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

export async function deleteUploadedImage(url: string | null | undefined): Promise<void> {
  if (!url) return;

  try {
    if (url.startsWith("/uploads/")) {
      // Lokálne úložisko (dev) — zmaž súbor z public/uploads.
      // path.basename() odstráni akékoľvek "../" pokusy o path traversal,
      // takže sa nedá zmazať nič mimo priečinka uploads.
      const filename = path.basename(url);
      await unlink(path.join(process.cwd(), "public", "uploads", filename));
    } else if (url.includes(".blob.vercel-storage.com/")) {
      // Vercel Blob (produkcia) — zmaž cez ich SDK.
      // Ak token nie je nastavený, del() zlyhá — chytíme to nižšie.
      const { del } = await import("@vercel/blob");
      await del(url);
    }
    // Externé URL (napr. Unsplash placeholder obrázky zo seed dát)
    // sa nemažú — nie sú naše a nemáme na to práva.
  } catch (e) {
    console.error(`Vymazanie starého obrázka zlyhalo (${url}), pokračujem ďalej:`, e);
  }
}
