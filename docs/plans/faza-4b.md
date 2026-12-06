# Phase 4b: photo framing and editor preview (branch `faza-4-admin`)

> **Status (2026-12-06): DONE on `faza-4-admin` — not pushed, not deployed.** Filip approved Vybrané práce, the `DESIGN.md` diff and the admin editor; the phone test passed (Android, home network). `tsc`, `lint`, `build` clean. Migration `0002` and the blur backfill ran on the Neon **dev** branch only; production steps are in `docs/nasadenie-faza-4.md`.

## What changed after the plan (Filip's decisions during the Chrome rounds)
| Topic | Final decision |
|---|---|
| Background under "whole photo" | Site-wide **blurred copy** (`FRAME_BACKGROUND = "blur"`), shown in every motion profile (it is a static ~32 px image). No per-photo choice. |
| Frame shape | **Follows the photo** on timeline, /portfolio, detail gallery, next-work card and a portrait first detail photo (3:4 / 4:5 / 1:1 / 4:3 / 3:2, clamped 3:5–16:9). These frames **always crop** around the focal point — never side bars, even for a 1:2 pen. |
| Fixed frames | Hero (always cover), Vybrané práce (big frame filling the right column; height = space between header row and bottom bar), landscape first detail photo. "Whole photo" only for extreme ratios (threshold 2.5 Vybrané práce, 2.4 detail). The portrait-frame experiment on Vybrané práce was reverted. |
| Timeline | Size by **area** (√ratio), every frame ≤ 70svh; size rhythm + alternating sides kept. Caption `[year]` → `[wood]` → nothing; line label for a yearless group = shared wood or nothing; year rail entry "Ďalšie" (4 languages). |
| Detail page | Portrait first photo: portrait frame ≤ 85svh, card beside it on desktop (`GlassCard beside`). |
| Titles (Vybrané práce) | No hyphenation, balanced wrap, > 18 characters → 20 % smaller, longest word always fits. |
| Admin | "Ako sa fotka ukáže": Auto / Výrez / Celá fotka + focal point (tap/drag/arrows) + preview grid (phone/desktop) via the same `Photo` + `lib/photoFrame.ts`. "Ako fotiť" guide inside the admin; sticky bar measures its height (`--admin-bar-h`) for scroll padding. Admin list plural "1 fotka / 2 fotky / 5 fotiek". |
| Dev only | `/dev/framing` comparison page — returns 404 unless `NODE_ENV === "development"`. |
| Preview uploads (2026-12-06) | Blob prefix per environment: `next dev` → `dev/`, Vercel preview → `preview/`, production (`VERCEL_ENV=production` only) → root; unknown → `dev/`. Deletion and orphan cleanup stay within the current prefix. Preview uses the Neon dev branch (`DATABASE_URL` for Preview only — `docs/nasadenie-faza-4.md`). |

## Context
Pens are tall and thin; every public place uses `components/ui/Photo.tsx` with `object-cover` in a fixed ratio, so they get cut off. The admin has no preview of what visitors see (only square thumbnails and the hero `CutoutEditor`). Goal: each photo is framed correctly everywhere by default, Matej can adjust it, and the editor preview and public pages use the same calculation.
Constraints: no video; no push/merge/deploy; production DB untouched (dev Neon branch + `dev/` Blob prefix only, never touch connection strings); nothing visual goes into `DESIGN.md` until Filip approves the Chrome examples; the plan is saved as `docs/plans/faza-4b.md` (same format as `faza-4.md`, English).

## Decisions (answered by Filip, 2026-12-02)
| Topic | Decision |
|---|---|
| Model | One mode per photo, same in all places. Per-place override is not built now. |
| Default | Automatic: if the photo's ratio is far from the frame's ratio, "whole photo" + background; otherwise cover. A new upload looks right with no clicks. Matej's explicit setting overrides it. |
| Hero | Always full-bleed cover, focal point only. "Whole photo" applies to the other places. |
| Backgrounds | Prototype two side by side on real pens: (A) work tone colour, (B) pre-blurred copy. No live CSS blur on big images. |
| Blurred copy | Tiny (about 32 px wide) blurred JPEG made with sharp on upload, stored with the photo, scaled up behind. Falls back to tone colour for reduced motion / lite profile. |
| Pen examples | Filip uploads real pens through the local dev admin. |
| Editor preview | Select a photo; a grid of live frames (hero, Vybrané práce, timeline, portfolio card, detail) with a phone/desktop toggle; tap in a frame to set the focal point. |

## Step 0 — Open items to confirm before coding
- The ratio threshold for "far from the frame" is a tunable constant, to be settled against the real pens during the prototype.
- "Dark background" was not chosen; it is not prototyped.

## Step 1 — Shared framing function (one source of truth)
New `lib/photoFrame.ts` (pure, no React, importable by server and client):
- `PLACES` table: place → frame ratio per breakpoint, taken from the current code (hero 100svh full-bleed; Vybrané práce 3/2 stack and pin; timeline `SHAPES` 4/3, 3/4, 3/2, 1/1; card; detail 4/5 or full-height, 3/2, 4/5).
- `resolveFrame(photo{width,height,fit,focalX,focalY}, place, viewport)` → `{mode: 'cover'|'contain', objectPosition, background}`. Auto rule applies when `fit` is null; hero always returns cover.
- Reuses `width`/`height` already in `work_photos`.

## Step 2 — Database (dev branch only, after pg_dump)
Migration `drizzle/0002_photo_framing.sql`, schema in `lib/db/schema.ts` (`work_photos`, line ~249):
- `fit` varchar(8) null (`'auto'|'cover'|'contain'`, null = auto), `focal_x`, `focal_y` real (0–100, default 50), `blur_url`/`blur_data` text null (tiny blurred placeholder; inline data URI keeps it to zero requests).
- Backfill: nothing needed, nulls mean automatic.
- Not applied to production; applying it is listed under "Filip does manually" in `faza-4b.md`.

## Step 3 — Upload pipeline
`lib/admin/image.ts`: after the existing sharp resize, also produce the 32 px blurred copy and return it with `photoPalette`; `addWorkPhoto` (`lib/admin/repo.ts:216`) stores it. Add a backfill script for existing rows (`scripts/`, dev DB only). Cleanup order unchanged: auth → validation → db → file cleanup.

## Step 4 — Admin API
- `PATCH app/api/admin/works/[id]/photos/[photoId]` (new handler beside the existing DELETE in the same route) with `validatePhotoFraming` in `lib/admin/validate.ts` (fit enum, focal 0–100). Wrapped in `adminRoute`.
- `lib/works.ts` (lines 35–66, 139–170): `Work.photos` becomes objects carrying url, width, height, fit, focal, blur; keep a `photoSize` compatibility field until all call sites are moved.

## Step 5 — Public rendering
`components/ui/Photo.tsx` takes the photo object and `place`, calls `resolveFrame`, and renders cover or contain, with the blur layer when the background is blurred. Call sites: `HomeHero.tsx:227` (cutout math stays on the cover crop), `SelectedWorks.tsx:59`, `Timeline.tsx:78` (also serves `/portfolio` and the home teaser), `app/[lang]/portfolio/[id]/page.tsx:126,170`, `CursorPreview.tsx:95`. No text changes, so no dictionary work.

## Step 6 — Editor preview and controls
New `components/admin/PhotoFramingEditor.tsx`, mounted from `WorkEditor.tsx` when a photo is selected in `PhotoManager.tsx`:
- Controls: fit (Auto / Cover / Whole photo) and focal point (+ reset). No background control: tone vs blurred is decided ONCE for the whole site after the Chrome comparison (a site-wide constant in `lib/photoFrame.ts`), so Matej has fewer choices on the phone.
- Grid of 5 frames rendered by the same `Photo` component and `resolveFrame` as the public site, phone/desktop toggle, tap to set the focal point (saved on release, same immediate-save pattern as tone).
- Touch-friendly, works at phone width, no JS-only dependence on the public side.

## Step 7 — Prototype first, then docs
1. Build Steps 1, 2 (dev), 3 and a throwaway comparison page at `/dev/framing` (the page itself checks `NODE_ENV === "development"` and calls `notFound()` otherwise, so it is 404 in production and preview builds, like the dev hero bowl; not relying on being untracked) that shows the same pen in all 5 places × tone vs blurred, phone and desktop widths.
2. Filip uploads pens in the local dev admin; I open the page in Chrome, screenshot, and we compare live.
3. Only after approval: write the visual decisions into `DESIGN.md` (Photo section line ~236, ratios line ~222, admin photos lines ~257–258), then finish Steps 4–6, update `beliwood-*` wiki pages and `beliwood-log.md`.

## Commit order
1. docs: `faza-4b.md` plan. 2. `lib/photoFrame.ts` + migration + upload blur. 3. Prototype page (dev only). 4. (after approval) DESIGN.md. 5. Photo component + public call sites. 6. Admin API + editor. 7. Wiki/docs.

## Risks
- Contain frames in tight layouts (pin mode `clip-path` reveal, cursor preview) may look empty; check each on pens.
- Inline blur data adds a few hundred bytes per photo to the page; confirm it stays small.
- `Work.photos` shape change touches every consumer; `tsc` will catch them.
- Tall pens in the hero focal point may still crop badly on phones; the preview shows this per photo.

## Verification
- `npx tsc --noEmit`, `npm run lint`, `npm run check:dict`, `npm run build` clean.
- In Chrome at ~390 px and ~1440 px on the dev server: upload a tall pen and a landscape photo; with no settings, pen shows whole in non-hero places, landscape covers; change focal point/fit and confirm the editor frames and public pages match; reduced-motion falls back to tone; Impeccable detector on touched pages; confirm production is untouched (`npm run db:which` shows the dev branch).

## Filip does manually
Review the Chrome comparison and approve before `DESIGN.md`; upload pen photos in the dev admin; apply `0002` to production later, after a dump (outside this task).
