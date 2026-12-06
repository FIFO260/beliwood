// ============================================================
// GET /api/dev/delete-policy?url=… — zmazal by BEŽIACI server tento súbor?
// (LEN `next dev`; Robot test robot/tests/07_file_safety.robot)
// ============================================================
// Po strate produkčného súboru (2026-12-07) Robot overuje rozhodnutie
// skutočného servera, nie len jednotkový test funkcie:
//  - belongsHere: patrí adresa do priečinka tohto prostredia
//    (lib/uploads.ts → isOwnBlob; lokálne /uploads/… vždy áno),
//  - stillReferenced: ukazuje na ňu ešte nejaký riadok v DB
//    (deleteFiles v lib/admin/route.ts by ju potom nezmazal).
// Nič nemaže. Mimo vývoja 404 (ako /api/dev/db-fingerprint).
// ============================================================

import { NextResponse, type NextRequest } from "next/server";
import { allReferencedUrls } from "@/lib/admin/repo";
import { BLOB_DIR, isOwnBlob } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") return new NextResponse(null, { status: 404 });
  const url = req.nextUrl.searchParams.get("url") ?? "";
  const local = /^\/uploads\/[\w.-]+$/.test(url);
  const used = await allReferencedUrls();
  return NextResponse.json(
    { url, blobDir: BLOB_DIR, belongsHere: local || isOwnBlob(url), stillReferenced: used.has(url) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
