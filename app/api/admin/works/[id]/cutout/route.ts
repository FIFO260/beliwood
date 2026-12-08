// ============================================================
// POST /api/admin/works/[id]/cutout — UŽ SA NEPOUŽÍVA (410 Gone)
// ============================================================
// Od 2026-12-08 patrí výrez pre hero FOTKE, nie dielu (hero môže v každej
// téme ukázať inú fotku diela, každú s vlastným výrezom). Nový endpoint:
//   /api/admin/works/[id]/photos/[photoId]/cutout
// Tento ostáva len preto, aby starý otvorený admin (pred obnovením
// stránky) dostal zrozumiteľnú chybu namiesto 404. Overenie prihlásenia
// (adminRoute) platí aj tu — neprihlásený dostane 401, nie túto správu.
// Zmazať spolu so stĺpcami works.cutout_* (neskoršia migrácia).
// ============================================================

import { adminRoute } from "@/lib/admin/route";
import { fail } from "@/lib/admin/http";

export const POST = adminRoute<{ id: string }>(async () =>
  fail(410, "Výrez sa teraz nahráva pri konkrétnej fotke. Obnov stránku (F5)."),
);
