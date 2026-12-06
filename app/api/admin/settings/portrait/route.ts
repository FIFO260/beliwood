// ============================================================
// POST /api/admin/settings/portrait — nahrať portrét pre „O mne"
// ============================================================
// Vráti adresu; do nastavení sa zapíše až pri uložení (PUT settings).
// Neuložený portrét nájde „Vyčistiť nepoužité súbory" (Účet).
// Na webe sa portrét ukáže LEN po potvrdení súhlasu (lib/author.ts).
// ============================================================

import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin/route";
import { processPhoto } from "@/lib/admin/image";
import { fail } from "@/lib/admin/http";

export const POST = adminRoute(async (req) => {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Súbor sa nepodarilo prijať — skús menší obrázok.");
  }
  const p = await processPhoto(form.get("file"));
  return NextResponse.json({ url: p.url }, { status: 201 });
});
