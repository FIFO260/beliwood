// ============================================================
// /api/admin/maintenance/orphans — „Vyčistiť nepoužité súbory"
// ============================================================
// GET    → zoznam súborov v úložisku, ktoré nepoužíva ŽIADNY záznam
//          v databáze (ani staré tabuľky products / portfolio_items /
//          wood_products — tie ešte existujú).
// DELETE → { urls: [...] } zmaže LEN súbory z posledného zoznamu
//          (každá adresa sa znova overí, že je nepoužitá a patrí do
//          priečinka tohto prostredia — dev/, preview/ alebo produkcia).
// Prostredia sa nemiešajú: v `next dev` sa vidí a maže len dev/uploads/,
// na Vercel preview len preview/uploads/, v produkcii len uploads/
// (lib/uploads.ts). Preview a `next dev` zdieľajú dev databázu: súbor
// nahraný na preview a zmazaný v `next dev` ostane v preview/ ako
// nepoužitý — vyčistí ho až toto tlačidlo na preview.
// ============================================================

import { NextResponse } from "next/server";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { list } from "@vercel/blob";
import { adminRoute, deleteFiles } from "@/lib/admin/route";
import { allReferencedUrls } from "@/lib/admin/repo";
import { BLOB_DIR, isOwnBlob } from "@/lib/uploads";
import { fail, readJson } from "@/lib/admin/http";
import { logActivity } from "@/lib/admin/activity";

const blobEnabled = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** Všetky súbory tohto prostredia v úložisku. */
async function storedFiles(): Promise<{ url: string; size: number }[]> {
  if (blobEnabled()) {
    const out: { url: string; size: number }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: BLOB_DIR, cursor, limit: 1000 });
      out.push(...page.blobs.map((b) => ({ url: b.url, size: b.size })));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  const names = await readdir(dir).catch(() => [] as string[]);
  return names.filter((n) => !n.startsWith(".")).map((n) => ({ url: `/uploads/${n}`, size: 0 }));
}

async function orphans() {
  const [files, used] = await Promise.all([storedFiles(), allReferencedUrls()]);
  return files.filter((f) => !used.has(f.url));
}

export const GET = adminRoute(async () => {
  const list = await orphans();
  return NextResponse.json({ orphans: list, totalBytes: list.reduce((s, f) => s + f.size, 0) });
});

export const DELETE = adminRoute(async (req, ctx) => {
  const urls = (await readJson(req, 256 * 1024))?.urls;
  if (!Array.isArray(urls) || urls.length > 2000 || !urls.every((u) => typeof u === "string")) {
    return fail(400, "Neplatný zoznam.");
  }
  const current = new Set((await orphans()).map((f) => f.url));
  const safe = (urls as string[]).filter((u) => current.has(u) && (u.startsWith("/uploads/") || isOwnBlob(u)));
  await deleteFiles(safe);
  await logActivity(ctx.userId, "cleanup", "files", null, `${safe.length} súborov`);
  return NextResponse.json({ deleted: safe.length });
});
