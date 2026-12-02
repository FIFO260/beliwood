// ============================================================
// lib/admin/gone.ts — odpoveď 410 pre vyradené admin endpointy
// ============================================================
// Starý admin (jedna veľká stránka + endpointy products, wood,
// portfolio, homepage, orders, upload) nahradil nový admin fázy 4
// (/api/admin/works, materials, settings, photos…). Staré adresy
// vracajú 410 Gone: „toto tu už nie je a nevráti sa" — jasnejšie než
// 404 a nikdy sa neodošle e-mail ani nezapíše objednávka (SPEC §9).
// Kód objednávok (api/order, košík) ostáva za príznakom predaja.
// ============================================================

import { NextResponse } from "next/server";

export const gone = () => NextResponse.json({ error: "Tento endpoint už neexistuje. Použi nový admin." }, { status: 410 });
