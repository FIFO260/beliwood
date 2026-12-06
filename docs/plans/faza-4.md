# Phase 4: admin (branch `faza-4-admin` from `faza-3-stranky`)

> **Status (2026-12-06): DONE on `faza-4-admin` — not pushed, not deployed.** Filip tested the admin on desktop and on his Android phone over the home network (login, new work, photos, "Pokračovať na názov", Zverejniť, "Zobraziť na webe", photo count in the list). `tsc`, `lint`, `build` clean. DB changes ran on the Neon **dev** branch only. What is left is deployment by Filip — `docs/nasadenie-faza-4.md`; afterwards removal of the old `ADMIN_PASSWORD` login (code by Claude, Vercel env by Filip).

> Approved by Filip on 2026-12-02 (4 rounds of questions + his addition: Neon dev branch and Blob `dev/` prefix).
> **No DB writes until Filip confirms the `pg_dump` backup.**

## Context
The admin is one 1,804-line client file (`app/admin/page.tsx`) from the old shop. Its tabs are products, wood, portfolio, homepage and orders.

Its weaknesses:
- **Login:** a constant HMAC token valid for 30 days that can't be revoked; a rate limit held in memory; no Origin check.
- **Homepage settings:** `PUT /api/admin/homepage` stores an unvalidated body.
- **Data:**
  - one photo per work;
  - works split across two tables (`portfolio_items` 0 rows, `products` 2 pens);
  - materials stored as shop rows with price and stock;
  - photos with no tone;
  - no hero cut-out;
  - no migrations at all (the schema was applied with `push`).

Phase 4 rebuilds the admin for **two people (Filip and Matej), mainly on Matej's Android phone**. One `works` table takes the 4 groups, multiple photos with order and tone, a positioned cut-out, materials with texts, validated home settings and secure DB sessions. The public pages from phase 3 switch to the new tables.

## Decisions (Filip, 2026-12-02, 4 rounds)
| topic | decision |
|---|---|
| Accounts | **Two accounts** (Filip, Matej): name + password (scrypt hash in the DB). |
| Creating accounts | `npm run admin:user` run locally by Filip (hidden input). **Forced password change on first login.** Matej gets a temporary password privately from Filip. |
| Old login | `ADMIN_PASSWORD` keeps working **until Filip confirms** the new login works on preview/production. Then it's removed from the code and **I tell Filip when to delete it in Vercel**. |
| Session | **30 days, sliding**. Expired and logged-out sessions are deleted from the DB. |
| Account screen | change own password · active sessions + "Odhlásiť všade" · activity log (90 days) |
| Device | **mainly Matej's Android phone**: mobile-first, desktop works too |
| Admin navigation | **bottom tab bar** Diela · Materiály · Domov · Účet; a left sidebar on desktop |
| Works list | **rows with a thumbnail**: name, `[group] [year]`, status; search + group filter |
| New work | **photos first**: pick photos → upload → fill in the fields; a **draft** until "Zverejniť" |
| Bulk upload | one "Pridať fotky" button with multiple selection (gallery or camera), max ~20 photos per work. In the browser: compression + HEIC→JPEG. Uploads run **2–3 at a time**, each photo has its own progress bar and a retry, and a failed photo doesn't block the others. The first photo is the cover until Matej picks another. |
| Photo order | **drag + ↑ ↓ arrows** + "Hlavná fotka" |
| Languages | **SK required, EN/DE/PL optional** per work and material. If empty, the site shows the SK text with `lang="sk"`. |
| Tone | the server computes **5 swatches** from the photo and uses the first; Matej can tap another one or "Reset". No hex input. |
| Cut-out | Upload **any transparent PNG** (from the phone's gallery cut-out or any tool); the server checks it really has transparency. A **live hero preview** (cover + BELIWOOD + cut-out): **drag** to move, **pinch / slider** to scale, plus "Reset". Position and size are stored **in percent of the photo**. One line of Android help (Samsung Gallery: long-press the subject → Save as image). No server-side background removal and no paid API. |
| Domov | hero work · selected works (max 5, ordered) · "O mne" texts + portrait (only after consent) · intro paragraph |
| Materials | **in the DB, edited in the admin**: species, [character], description, grain photos with order |
| Orders | **tab and API removed** (410). The empty `orders` table stays read-only. The checkout code stays behind the flag. |
| Delete | **archive first**, permanent delete only from the archive, with a dialog naming the work and its photo count. Photos are deleted from storage as well. |
| Admin look | dark only, DESIGN.md tokens (Uncut Sans, rounded corners, pills, hairlines, no shadows), Operate mode (no decoration) |

## Changes that need Filip's OK when the plan is approved
- **SPEC §14 says "admin login: Filip only".** It becomes 2 accounts (Filip, Matej).
- **The privacy page** (all 4 languages) gains admin-login processing:
  - name, password hash;
  - sessions (browser, last used, 30 days);
  - a hashed IP for the login limit (15 min);
  - the activity log (90 days).
- **Admin texts** go into `dictionaries/admin.sk.json`, **Slovak only** (both users speak Slovak). This follows the rule "text only in dictionaries".
- `sharp` becomes a direct dependency (server-side re-encoding, EXIF/GPS removal, tone, transparency check). It was already planned in phase 2.

## 0. Separate dev environment (Filip's addition on approval)
Local dev, preview and production share **one** Neon database today, and uploads from `next dev` go to the same Blob store.

**Neon dev branch.** Before any DB change, I'll give Filip a step-by-step guide. He does it **himself** in the Neon console: create a `dev` branch from `main`, copy its connection string, put it into `.env.local` as `DATABASE_URL`, then restart `npm run dev`.
- I **never read or write the connection string**.
- I only check that the app connects to a different branch, via a read-only query of `current_database()` / the branch name plus a count of rows.
- **Everything runs on the dev branch first:** all migrations, the data migration and test uploads.
- **Production** gets the migrations only at deploy time (phase 7 / after approval), after a fresh `pg_dump`.

**Blob prefix:** uploads go to `${UPLOAD_PREFIX}uploads/…`:
- `UPLOAD_PREFIX = "dev/"` in `next dev` (`NODE_ENV === "development"`), otherwise empty;
- "Vyčistiť nepoužité súbory" and deletion work only within the current prefix, so dev never deletes a production file and vice versa.

## 1. Database
**Step 0, me without the DB:**
- `drizzle-kit generate` creates the **baseline** `drizzle/0000_baseline.sql` from the current schema (files only).
- Add scripts `db:generate`, `db:migrate`, `db:studio`, `admin:user`, and `.env.example` (variable names only).
- **STOP. Filip runs `pg_dump` (encrypted, with a deletion date per SPEC §14) and confirms.**

**Step 1, after the confirmation:**
- Mark the baseline as applied (one row in `drizzle.__drizzle_migrations`, without running its SQL).
- Then `0001_admin` with the new tables. The old tables **stay** this phase (no DROP).

New tables (`lib/db/schema.ts`):
- **`admin_users`:** `id`, `username` unique, `password_hash` (scrypt + salt), `must_change_password`, `created_at`, `last_login_at`
- **`admin_sessions`:**
  - `id` = sha256(token), `user_id` FK cascade;
  - `created_at`, `expires_at`, `last_seen_at`;
  - `user_agent` (shortened to the browser + system).
- **`login_attempts`:** `key` (sha256 of IP + salt, or of the username), `count`, `window_start`
- **`activity_log`:** `id`, `user_id`, `action`, `entity`, `entity_id`, `label`, `created_at`. Entries older than 90 days are deleted on writes.
- **`works`:**
  - `id`, `status` (draft | published | archived), `group` (nabytok | doplnky | objekty | material);
  - `name_sk` not null, `name_en/de/pl`, `description_sk/en/de/pl`;
  - `wood` (species key → materials), `year`, `dimensions`;
  - `tone`, `tone_manual`;
  - `cutout_url`, `cutout_x`, `cutout_y`, `cutout_scale` (percent);
  - `featured_order`;
  - `legacy_source` + `legacy_id` (old addresses);
  - `created_at`, `updated_at`.
- **`work_photos`:** `id`, `work_id` FK cascade, `url`, `width`, `height`, `palette` (json, 5 colours), `sort_order` (0 = cover), `created_at`
- **`materials`:**
  - `id`, `key` unique (e.g. `dub-bahenny`);
  - `name_sk/en/de/pl`, `character_sk..`, `text_sk..`;
  - `sort_order`, `status`;
  - `legacy_ids` (old wood_products IDs).
- **`material_photos`:** like `work_photos`
- **`homepage_settings`:** a new column `content` (json, validated shape): `{ heroWorkId, selectedWorkIds[≤5], intro{sk,en,de,pl}, about{p1{…},p2{…}}, portraitUrl }`. The old columns stay unused.

**Data migration** (`scripts/migrate-works.ts`, run only after the backup, idempotent, dry-run first):
- the 2 pens from `products` → `works` (group from the category, `material` → wood/description, dimensions, 1 photo);
- `portfolio_items` (0 rows) → `works`;
- `wood_products` (2× "Dub bahenný") → 1 `materials` row + photos;
- price, SKU and stock are **not copied**.

Old addresses:
- `/portfolio/v10` → 308 to the new ID (via `legacy_source = 'products'`);
- `/materialy/107` → key, as before.

## 2. Login and security (`lib/auth/`)
- **`password.ts`:** scrypt from `node:crypto` (no new dependency), `timingSafeEqual`, no early return on length.
- **`session.ts`:**
  - a 32-byte random token; the cookie `bw_admin` is `httpOnly`, `secure`, `sameSite=strict`, `path=/` (`__Host-` prefix in production);
  - the DB stores only the token's hash;
  - sliding expiry (`expires_at` moved at most once per hour).
- **`requireAdmin(req)`** used by every admin route:
  - for POST/PUT/PATCH/DELETE, checks that **`Origin`** equals the site's host, otherwise 403;
  - session → 401;
  - `must_change_password` → 403, except for the password-change route.
- **Login:**
  - limit **10 attempts / 15 min per IP** (hashed, from `x-vercel-forwarded-for` / `x-real-ip`) **and per username**, stored in the DB, then **429**;
  - generic error message;
  - activity log entry.
- **Logout** deletes the session. "Odhlásiť všade" and a password change delete all of the user's other sessions.
- **Server gate:** `app/admin/(app)/layout.tsx` checks the session on the server and otherwise redirects to `/admin/login`. No more probing `GET /api/admin/products`.
- **Transition:** the old `ADMIN_PASSWORD` login works in parallel, only as a fallback. A separate commit removes it after Filip confirms.

## 3. Upload and photos
**Browser (`components/admin/PhotoUploader.tsx`):**
- `<input type="file" multiple accept="image/*">` (Android: gallery and camera);
- a queue of 3 parallel uploads with per-photo progress (reuse `uploadWithProgress` + `compressImage` from `lib/compressImage.ts`, including heic2any);
- retry, a limit of 20;
- the first photo becomes the cover.

**Server (`app/api/admin/photos`):**
- `requireAdmin`, ≤ 4 MB, file type checked from its first bytes (existing logic from `upload/route.ts`);
- **sharp** re-encodes to JPEG (max 2400 px, which also strips EXIF/GPS);
- width and height, **palette of 5 colours** (`lib/photoColor.ts`, planned in phase 2);
- Blob `put`, then a `work_photos` row right away (the work exists as a draft from the first photo, so no file is left orphaned);
- returns `{id, url, palette}`.

**Cut-out:** a PNG ≤ 4 MB; sharp checks `hasAlpha` and that a meaningful share of pixels is transparent, otherwise "Obrázok nemá priehľadné pozadie".

**Deleting** a photo, work or material deletes the Blob file (`lib/uploads.ts` `deleteUploadedImage`). **"Vyčistiť nepoužité súbory"** (Účet → Údržba) lists Blob files that are not in the DB and deletes them only after confirmation.

**`docs/foto-navod.md`** (short version from the phase-2 plan) + a one-line tip next to the upload.

## 4. Admin API (`app/api/admin/…`)
Every handler: `requireAdmin` → validation (`lib/admin/validate.ts`, handwritten, `req.json()` in try/catch → 400, IDs `^[1-9]\d{0,8}$`) → DB (`lib/admin/repo.ts`) → Blob cleanup → activity log → `revalidatePath`.

Endpoints:
- `works` (GET list, POST new draft) and `works/[id]` (GET, PATCH fields/status/tone/cut-out, DELETE only when archived);
- `works/[id]/photos` (POST upload, PATCH order) and `photos/[id]` (PATCH palette choice, DELETE);
- `materials` + `materials/[id]` + their photos;
- `settings` (GET, PUT with shape validation; work IDs must exist and be published);
- `account/password`, `account/sessions` (GET, DELETE one / all), `activity` (GET);
- `maintenance/orphans` (GET list, DELETE after confirmation).

**Removed:**
- `products`, `wood`, `portfolio`, `homepage` and `orders/*` → **410** (`api/order` already returns 410 behind the flag);
- `upload` is replaced by `photos`.

## 5. Admin UI (dark, mobile-first, Operate mode)
- `app/admin/login/page.tsx`, `app/admin/zmena-hesla/page.tsx` (forced password change);
- `app/admin/(app)/layout.tsx`: bottom tab bar (phone) / sidebar (desktop), session gate;
- `(app)/diela/page.tsx` (list), `(app)/diela/[id]/page.tsx` (editor):
  - photos at the top (uploader, thumbnails with drag/↑↓/"Hlavná fotka"/delete);
  - fields: name, group, wood (from materials), year, dimensions;
  - **SK | EN | DE | PL language tabs** for name and description;
  - tone swatches, cut-out editor with live hero preview (`components/admin/CutoutEditor.tsx`, pointer events: drag, pinch, slider);
  - a sticky bottom bar: Uložiť · Zverejniť / Skryť (koncept) · Archivovať; a warning about unsaved changes.
- `(app)/materialy/…` (the same pattern without the cut-out);
- `(app)/domov/page.tsx`: hero picker with preview, selected works (5, ordered), intro and "O mne" (SK + optional languages), portrait with a warning "len so súhlasom";
- `(app)/ucet/page.tsx`: password, sessions, activity, maintenance.

Components go in `components/admin/*`. Reuse `Photo`, `Arrow`, the tokens from `globals.css`, `GlassCard` (hero preview) and the `HomeHero` layout values for the preview.

Craft floor:
- inputs at 16 px (no zoom on Android/iOS), targets ≥ 44 px;
- `aria-live` messages;
- keyboard-operable drag alternatives (arrows);
- empty states.

**Delete** `app/admin/page.tsx` after the move. `lib/adminValidation.ts` gives way to `lib/admin/validate.ts`.

## 6. Public pages on the new tables
- **`lib/works.ts`:** reads `works` + `work_photos`, published only, language fallback to SK (with `lang`), `photos[]` from the gallery, `tone`, `cutout` + position, `dimensions`. The `v10` prefix gives way to a 308 redirect by `legacy_id`.
- **`lib/species.ts` → `lib/materials.ts`:** reads `materials` + photos and texts. The dictionaries' `materials.species.*` stay only as a fallback when the DB is empty.
- **`lib/homeData.ts`:** hero and selected works from `content`, intro and "O mne" from `content` (fallback to the dictionary). The portrait only when `AUTHOR_NAME_CONFIRMED`.
- **`HomeHero`:** the cut-out is placed by `cutout_x/y/scale` in percent (the same calculation as in the admin preview).
- **`lib/categories.ts`:** `toGroup` stays only for the data migration.

## 7. Docs
SPEC §7/§14, the privacy page (4 languages), the wiki (`beliwood-admin-a-upload`, `beliwood-datovy-model`, `beliwood-review-2026-11-29`: close #2 #4 #5 #7 #9 + baseline), and a DESIGN.md admin section (shown before commit, as before).

## Commit order
1. `docs/plans/faza-4.md`
2. baseline migration files + db scripts + `.env.example` + Blob `dev/` prefix — **STOP: Filip creates the Neon dev branch (my guide), switches `.env.local`, takes a `pg_dump` and confirms**
3. schema `0001_admin` + migration **on the dev branch** (after confirmation)
4. auth (`lib/auth`, login, logout, rate limit, Origin, gate) + `admin:user` script
5. `photoColor` + photos API + cut-out check
6. works/materials/settings/account API + 410 for the old ones
7. data migration of the works and materials (dry-run, then for real after confirmation)
8. admin UI: layout + login + password change
9. admin UI: works (list, editor, uploader, cut-out)
10. admin UI: materials, home, account
11. public pages on the new tables + redirects
12. remove the old admin + privacy/SPEC texts
13. DESIGN.md (after approving the diff)
14. remove `ADMIN_PASSWORD` (**only after Filip confirms**, plus instructions for Vercel)
15. wiki

After each group: `git diff --stat` + when to restart `npm run dev`. No push, merge or deploy.

## Risks
- **Locking ourselves out:** the old login stays in parallel until it's confirmed; `admin:user` works locally at any time.
- **Data migration:** backup + dry-run + idempotent script + old tables kept (rollback = public pages read the old ones again, by reverting the commit).
- **Vercel request limit of 4.5 MB:** compressing in the browser keeps files under 4 MB; larger files get a clear error.
- **sharp on Vercel:** added as an explicit dependency, check `npm run build`.
- **Pinch on the cut-out vs page scroll:** `touch-action: none` only on the preview, slider as an alternative.
- **Activity log = personal data** → 90 days, mentioned on the privacy page.

## Verification
- `tsc`, `lint`, `check:dict`, `npm run build` (Filip), Impeccable detector on the admin.
- **Security** (curl):
  - 11th wrong login → 429 (also after restarting the server = the DB holds it);
  - POST with a foreign `Origin` → 403;
  - without a session → 401 / redirect;
  - the cookie has the right flags;
  - logout makes the session invalid;
  - "Odhlásiť všade" works;
  - forced password change.
- **Chrome at 390 px** (as a phone) and 1440 px:
  - upload 20 photos at once with one failing (retry);
  - drag + arrows;
  - tone swatch;
  - cut-out drag/slider and a matching position on the public hero;
  - draft → publish → archive → delete (Blob files gone);
  - home settings reflected on the home page.
- **Public pages:** works from `works`, old `/portfolio/v10` → 308, materials from the DB, `scrollWidth` check, 0× name without consent.
- Orders API → 410; no admin tab for orders.

## Filip does manually
- Create the Neon `dev` branch and switch `.env.local` to it (following my guide, without sharing the connection string).
- `pg_dump` before step 3 (and before 7), then confirm. Production: a fresh `pg_dump` before the migrations at deploy time.
- `npm run admin:user` for himself and Matej (temporary password for Matej privately).
- Test the new login on preview/production → confirm → I'll tell you when to delete `ADMIN_PASSWORD` in Vercel.
- Approve the privacy-page and SPEC §14 changes and the DESIGN.md diff.
- `npm run build` and the wiki review.
