// ============================================================
// lib/admin/http.ts — spoločné pomôcky pre admin API
// ============================================================
// Každý endpoint ide v poradí: auth → validácia → db → upratanie.
// Tieto pomôcky riešia opakované kúsky:
//  - readJson: telo požiadavky ako JSON; pokazené telo = 400, nie 500
//    (predtým req.json() bez try/catch → chyba servera),
//  - parseIdParam: ID z adresy LEN ako kladné celé číslo
//    (predtým parseInt("12abc") = 12),
//  - fail: jednotná chybová odpoveď { error } so stavom.
// ============================================================

import { NextResponse, type NextRequest } from "next/server";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Telo ako objekt, alebo null (neplatný JSON, pole, príliš veľké). */
export async function readJson(req: NextRequest, maxBytes = 64 * 1024): Promise<Record<string, unknown> | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  try {
    const body: unknown = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** „12" → 12; čokoľvek iné (aj „12abc", „0", „-1") → null. */
export function parseIdParam(raw: string): number | null {
  return /^[1-9]\d{0,8}$/.test(raw) ? Number(raw) : null;
}
