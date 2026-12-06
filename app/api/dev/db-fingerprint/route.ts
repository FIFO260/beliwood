// ============================================================
// GET /api/dev/db-fingerprint — ku ktorej DB je pripojený BEŽIACI server?
// (LEN `next dev`; fáza 4c — poistka Robot Framework testov)
// ============================================================
// Robot testy vytvárajú a mažú dáta. .env.local môže hovoriť „dev
// vetva", ale ak je v termináli exportovaná iná DATABASE_URL, `next dev`
// použije tú (problém z 2026-12-02). Preto sa testy pred štartom spýtajú
// priamo bežiaceho servera.
//
// Vracia LEN:
//  - fingerprint = prvých 10 znakov SHA-256 z mena servera DB (ako
//    `npm run db:which`) — z neho sa adresa ani heslo spätne nezistí,
//  - uploadPrefix = predpona v Blobe ("dev/" pri next dev),
//  - storage = "blob" (Vercel Blob, pod predponou) alebo "local"
//    (public/uploads — keď v .env.local nie je token Blobu; súbory
//    vtedy vôbec neopustia počítač). Rovnaká podmienka ako storeFile()
//    v lib/admin/image.ts.
// Mimo vývoja (preview, produkcia, `next start`) → 404, ako /dev/framing.
// ============================================================

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { UPLOAD_PREFIX } from "@/lib/uploads";

// vždy nanovo (žiadna cache) — odpoveď závisí od prostredia servera
export const dynamic = "force-dynamic";

export function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }
  let fingerprint: string | null = null;
  try {
    const host = new URL(process.env.DATABASE_URL ?? "").hostname;
    fingerprint = createHash("sha256").update(host).digest("hex").slice(0, 10);
  } catch {
    // DATABASE_URL chýba alebo nie je URL → fingerprint null (testy odmietnu bežať)
  }
  const storage = process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? "blob" : "local";
  return NextResponse.json({ fingerprint, uploadPrefix: UPLOAD_PREFIX, storage }, { headers: { "Cache-Control": "no-store" } });
}
