# Plan: theme „Pôvodná" (original palette) as the default + 3-way theme pill + hero per theme

## Context
Matej wants the original BeliWood palette back (ink #0D1321, linen #FFEDDF, lime #C5D86D,
rose #86615C). Filip (2026-12-08): add it as a **third theme „Pôvodná"** and make it the
**default** (new visitors + JS off). „Tmavá" (night + brick) and „Svetlá" (paper) stay.
Pôvodná gets its own logos (linen „Beli" + lime „Wood") and its own hero photo (the pen on a
meadow, green matches lime). Tmavá/Svetlá keep the desk photo. The theme switch is a 3-way
pill, stored only in localStorage, applied before first paint. Localhost only, no push.

### Decisions made in the question rounds (2026-12-08)
- **Rose:** decorative only (#86615C: borders, rings, glass tints). Muted text uses the
  lighter tint **#A27B76** (4.97:1 on ink). WCAG: linen/ink 16.3, lime/ink 11.9,
  rose/ink 3.43 (fails text AA, so not used for text).
- **Lime replaces brick 1:1** in Pôvodná: accent, accent-text, links, „Wood", ring edge,
  focus, active pill. Lime and linen never sit on top of each other (1.37:1). Text on a
  lime fill is ink.
- **Pill:** three words „Pôvodná · Tmavá · Svetlá" in one glass pill, the active one with
  an accent fill, built as real radio buttons. Full width in the mobile menu.
- **Favicon/apple-icon:** Pôvodná (ink background, linen + lime mark).
- **Data model:** cut-out moves **per photo**, plus a **hero photo per theme** in Domov.
  The migration only ADDS columns and copies values. `works.cutout_*` stays and is dropped
  later in a separate migration, after production is verified. Production gets the migration
  at deploy, after a fresh pg_dump.
- **Loading:** the active theme's photo loads right away. The other themes' photos preload in
  the background after load, **except** with Save-Data or a slow connection (`saveData`,
  `effectiveType` 2g/3g), where they load only on switch.
- **Pen photos:** Matej's real pen (work #1 „Roller"). Files are git-ignored in
  `docs/ref/screenshots/hero/`: `hero-pero-luka.jpg` + `-vyrez.png` (Pôvodná) and
  `hero-pero-stol.jpg` + `-vyrez.png` (Tmavá/Svetlá, same as production). Size 2400×1610,
  cut-out at x=50 y=50 scale=100.

Work on a new branch `tema-povodna`, saving this plan as `docs/plans/2026-12-08-tema-povodna.md`.
Commits are local only and nothing is pushed.

---

## 1. Tokens, head script, theme pill
**`app/globals.css`**
- `:root, :root[data-theme="original"]`: Pôvodná, the new default. Values:
  - `--bg #0D1321`, `--fg #FFEDDF`, `--muted #A27B76`
  - `--line rgb(255 237 223 / .14)`
  - `--accent #C5D86D`, `--accent-text #C5D86D`
  - `--on-photo #FFEDDF`, plus a new `--rose #86615C` (decorative)
  - `--surface`: a slightly lighter ink. The exact shade is proposed in the prototype and
    approved by Filip; check that muted text on it stays ≥ 4.5:1.
- `:root[data-theme="dark"]`: today's `:root` values moved over, unchanged.
- `:root[data-theme="light"]`: add the values it used to inherit from dark (`--accent`
  brick, `--on-photo`).
- New tokens:
  - `--on-accent`: text on an accent fill. Ink in Pôvodná, cream in Tmavá/Svetlá.
  - `--logo-wood`: lime in Pôvodná, brick in the other two.
  - Audit every `bg-accent` / `background: var(--accent)` (e.g. `globals.css:225`) and use
    `--on-accent` for the text on it.

**`lib/motion.ts`**
- `HEAD_SCRIPT` (:212) accepts `original|dark|light` from `bw-theme`. Stored `"dark"` and
  `"light"` stay valid: they only existed after an explicit click.
- A `Theme` type plus a `THEMES` list.
- `restoreHtmlAttributes()` (:197) handles all three values. Keep the „keep in sync" comment.

**`components/nav/Toggles.tsx`**
- `ThemeToggle` becomes a `role="radiogroup"` with three `<input type="radio">` + label,
  arrow keys native.
- `readTheme` returns 3 values. Server snapshot `"original"`.
- The MutationObserver stays.
- Used in `components/Navbar.tsx` :177 (desktop) and :221 (mobile).

**Other places**
- `dictionaries/{sk,en,de,pl}.json`, `ui`:
  - Add `themeOriginal`: Pôvodná / Original / Original / Oryginalny.
  - Check whether the privacy text `s7p` needs to mention the 3 values. It names the keys,
    and those are unchanged.
- `app/admin/layout.tsx`: set `data-theme="dark"` on `<html>` so admin looks as it does today.
  `global-not-found.tsx` gets Pôvodná as the default.
- `components/DevLinkCheck.tsx`: adjust to the 3 themes.
- With JS off: no attribute → Pôvodná, so nothing to do.

## 2. Logos per theme
**`scripts/brand-logo.ts`**
- Generalise `build()` and `icons()` to take a palette: `{bg, beli, wood, beliTo}`.
- New run with source `public/brand/beliwood-znak-povodna.png`, keyed by BG #0D1321 /
  LINEN #FFEDDF / LIME #C5D86D. It outputs:
  - `public/brand/beliwood-znak-povodna-pruhladna.png` (transparent, trimmed, 1600 px)
  - `public/brand/beliwood-logo-povodna.svg` (linen + lime, transparent; shapes from the
    existing `public/logo.svg` parser)
  - Icons `app/icon.png` / `app/apple-icon.png` from the Pôvodná mark on an ink background.
- Detailed Slovak comments. First `chmod 644` the two read-only (`-r--------`) source PNGs.

**Where the logos are used**
- Header `components/ui/Logotype.tsx:17`: drop the `BRICK` constant and set „Wood"
  `fill="var(--logo-wood)"`. „Beli" stays `currentColor`. No new asset.
- Rings `components/home/materials/GrowthRings.tsx:29`: import a third variant. In
  `scene.module.css:99`, the default (no attribute / `original`) shows Pôvodná,
  `data-theme="dark"` shows tmava, and `light` shows svetla.

## 3. DB: cut-out per photo + hero per theme (Neon **dev** branch only)
Before any write, confirm with Filip that `.env.local` points at the dev branch and that a
`pg_dump` exists. Check only read-only with `npm run db:which`, never printing env values.

**Schema and migration**
- `lib/db/schema.ts`, `work_photos`: add `cutoutUrl, cutoutX, cutoutY, cutoutScale`
  (same types as on `works`, :233).
- Migration `drizzle/0003_photo_cutout.sql` (via `npm run db:generate`, then hand-add the
  UPDATE):
  ```sql
  ALTER TABLE work_photos ADD COLUMN cutout_url text, ADD COLUMN cutout_x real,
    ADD COLUMN cutout_y real, ADD COLUMN cutout_scale real;
  UPDATE work_photos p SET cutout_url=w.cutout_url, cutout_x=w.cutout_x,
    cutout_y=w.cutout_y, cutout_scale=w.cutout_scale
  FROM works w WHERE p.work_id=w.id AND p.sort_order=0 AND w.cutout_url IS NOT NULL;
  ```
  No DROP. From now on `works.cutout_*` is frozen: no longer read or written, kept as a backup.

**Domov content** (JSON, no migration)
- `HomeContent` (schema.ts:148) gets `heroPhotos: { original: number|null; dark: number|null;
  light: number|null }`.
- `validateHomeContent` (`lib/admin/validate.ts:211`): the default is all null. Each id must
  exist and belong to a published work. Check this in `app/api/admin/settings/route.ts`
  like the hero/selected works (:36).
- Fallback per theme: `heroPhotos[t]`, otherwise today's logic (heroWorkId → main photo).
  Empty pickers therefore mean today's behaviour.

**Admin API and repo**
- New route `app/api/admin/works/[id]/photos/[photoId]/cutout/route.ts`: POST (upload) and
  PATCH/DELETE (position). It copies the pattern of today's `works/[id]/cutout/route.ts`:
  `adminRoute` → `processCutout` → repo → `deleteFiles([old])` → `logActivity` →
  `revalidatePublic()`.
- The old route stays, but returns 410 with a Slovak comment.
- `lib/admin/repo.ts`:
  - `setPhotoCutout` / `patchPhotoCutout`.
  - Deleting a photo also deletes its cut-out.
  - `allReferencedUrls()` (:444) adds `work_photos.cutout_url` and **keeps**
    `works.cutout_url`, so the frozen backup blobs are never deleted.
- Validator: reuse the cut-out ranges from `validate.ts:121`.
- `scripts/prod-file-audit.ts`: add the new column.

**Admin UI**
- `components/admin/CutoutEditor.tsx` takes a `photo` (url, size, focal point) instead of
  the work's main photo.
- `WorkEditor.tsx:282`: a „Výrez" button on each photo in the photo list opens the editor
  for that photo.
- `components/admin/HomeSettings.tsx`: three pickers „Hero — Pôvodná / Tmavá / Svetlá",
  each a thumbnail grid of photos from published works grouped by work, plus „Predvolené"
  (null). `domov/page.tsx` loads all photos of published works.

## 4. Public hero
**`lib/homeData.ts` + `lib/works.ts:147`**
- `getHomeData` returns `heroes: HeroVariant[]`, where each variant is
  `{ themes: Theme[], work: HomeWork, frame, cutout?, cutoutPos? }`.
- The cut-out is read from the photo.
- Deduplicate by photo id: Tmavá and Svetlá share the desk photo, so it renders once with
  `themes:["dark","light"]`.
- Adapt dev `SAMPLE_HEROES` (`lib/devSamples.ts`) to the new shape.

**`components/home/HomeHero.tsx`**
- Render one layer group per variant (photo + cut-out + glass card when the work differs)
  with `data-hero-for="original"` / `"dark light"`.
- CSS shows only the active one:
  ```css
  [data-hero-for] { display: none; }
  :root:not([data-theme]) [data-hero-for~="original"],
  :root[data-theme="original"] [data-hero-for~="original"],
  :root[data-theme="dark"] [data-hero-for~="dark"],
  :root[data-theme="light"] [data-hero-for~="light"] { display: contents; }
  ```
- The fixed `100svh` frame and absolute layers mean no layout shift on switch.
- **Loading:** as recommended in `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md:1316`
  (theme-dependent images): all hero photos use `loading="lazy"` + `fetchPriority="high"`,
  without `preload`. A hidden (`display:none`) lazy image doesn't download, and the visible
  one downloads right at the first layout, because the theme is already set by the head
  script. This avoids wasting the default theme's photo on Tmavá/Svetlá visitors.
- **Background preload:** after `load` plus `requestIdleCallback`, set `loading="eager"` on
  the hidden variants' `<img>` (photo + cut-out). Skip this when
  `navigator.connection?.saveData` is set or `effectiveType` is in `slow-2g|2g|3g`; those
  images then load only on switch. The blur placeholder stays as the fallback.
- **GSAP:** the intro clip and the scroll scale (:217) must act on **all** variants: use a
  shared wrapper, or `querySelectorAll` instead of one ref. Check that switching theme
  during or after the intro doesn't break the animation, and keep the `clearProps` wrapper
  from the 2026-12-06 bug.
- Without JS, Pôvodná is visible and everything is static.

## 5. Dev data (localhost, through the admin in the browser)
1. Run the migration on the dev branch: `npm run db:migrate`. Verify read-only that work #1's
   main photo has the copied cut-out. If it doesn't, upload `hero-pero-stol-vyrez.png`
   (x=50, y=50, scale=100).
2. In the admin for work #1 „Roller":
   - upload `hero-pero-luka.jpg` as a new photo (not the main one);
   - set its cut-out to `hero-pero-luka-vyrez.png` at x=50, y=50, scale=100. Uploads go to
     `dev/` or local.
3. In Domov, set the heroes: Pôvodná = meadow photo, Tmavá = Svetlá = desk photo.

## 6. Documentation (DESIGN.md only after Filip approves the screenshots)
- `CLAUDE.md` palette rule: three themes. Pôvodná is the default and lime is allowed again,
  **only** in Pôvodná. Also align `SPEC.md:61-64` and `PRODUCT.md:45` (they say lime is
  removed).
- `DESIGN.md`: frontmatter tokens for the original palette, the theme section (L115, L128),
  the rings logo (L190), navigation/pill (L227), Brand marks (L232-235).
- Wiki: update `~/Muro2/vault/wiki/projects/beliwood*.md` (data model: cut-out per photo,
  heroPhotos; themes) and add an entry to `beliwood-log.md`.

## Verification
- `npx tsc --noEmit`, `npm run lint`, `npm run build` all clean. Run the Impeccable detector
  on the home page and fix any findings.
- `next dev` + Claude in Chrome at **390 px** and desktop, for each of the three themes:
  - Screenshots of the hero, the rings scene and the header (pill + logotype), sent to Filip.
  - Switching: the hero swaps photo + cut-out without reload or layout shift (check CLS in
    the Performance panel).
  - The network tab shows only the active photo before `load`.
  - With Save-Data emulated (or a slow-3G throttle) there's no background preload.
  - A reload keeps the theme without a flash.
  - With JS off you get Pôvodná.
  - A language switch keeps the theme.
  - Keyboard control of the pill (arrows, focus ring visible in all themes).
- Contrast: re-check the final `--surface`/`--muted` pair at ≥ 4.5:1, and focus rings and
  the active pill text (ink on lime).
- Admin: edit a cut-out per photo, use the Domov pickers, delete a photo with a cut-out →
  its blob is deleted (only under `dev/`); `works.cutout_url` blobs stay.
- Robot tests (`robot/`): run the existing ones and add a check that the pill has 3 options
  and that the theme survives a reload.
