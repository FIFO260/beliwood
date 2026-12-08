ALTER TABLE "work_photos" ADD COLUMN "cutout_url" text;--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "cutout_x" real;--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "cutout_y" real;--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "cutout_scale" real;--> statement-breakpoint
-- RUČNE DOPLNENÉ (2026-12-08): výrez sa presúva z diela na fotku.
-- Hodnoty z works.cutout_* sa skopírujú na HLAVNÚ fotku diela
-- (sort_order = 0) — tú hero zobrazovalo doteraz. Stĺpce na works sa
-- NEMAŽÚ (záloha, kým sa produkcia neoverí; zmaže ich neskoršia migrácia).
-- Opakované spustenie neprepíše už nastavený výrez fotky (IS NULL).
UPDATE "work_photos" AS p
SET "cutout_url" = w."cutout_url",
    "cutout_x" = w."cutout_x",
    "cutout_y" = w."cutout_y",
    "cutout_scale" = w."cutout_scale"
FROM "works" AS w
WHERE p."work_id" = w."id"
  AND p."sort_order" = 0
  AND w."cutout_url" IS NOT NULL
  AND p."cutout_url" IS NULL;
