# Phase 2: design system (branch `faza-2-dizajn-system`)

> Approved by Filip on 2026-12-01 with two additions (§9 privacy text, §10 CSP note for phase 6). `DESIGN.md` is drafted from the "Decisions" + "Tokens" sections below and committed only after Filip approves its text.
> Working rules: no push/merge/deploy, no DB access, commits only on this branch, stop after each commit group and show `git diff --stat`.

## Context
Phase 1 left the site legally clean but still in the old e-shop look (ink/linen/lime/rose, Playfair from Google Fonts — which the CSP actually blocks in production). Phase 2 builds the **design system** the pages in phase 3 will use: tokens, fonts, base components, the motion module, theme + motion toggles, honest placeholders, and the colour-from-photo tool. Decisions come from 5 question rounds with Filip on 2026-11-30 (below). Inspiration: Dieste (black, brick, photo-led, timeline) + Vandana (paper theme, Motion toggle) — principles only.

## Decisions (Filip, 2026-11-30)
| topic | decision |
|---|---|
| Theme | **Dark default + visible light toggle** |
| Dark base | warm near-black `#0C0A09` |
| Light base | cool grey paper `#E9E9E6` (Vandana tone) |
| Accent | `#A55F2D` **temporary** — retuned from Filip's own photos (script, see §5) |
| Photo colour | computed on upload (sharp), stored per work, **admin can override**; used for loading background, timeline dot, hover |
| Font | **Uncut Sans** (Kasper Nordkvist, SIL OFL 1.1), self-hosted variable woff2. Glyph check done: all SK/PL/DE letters + `× – „ " … →` present (473 code points). Not on Impeccable's overused list (`reference/new-work.md:56`). |
| Headings | normal case, giant, negative tracking |
| Labels / metadata | square brackets `[Orech] [2025] [120 × 60 cm]`, same font |
| Home hero | split name `BELI` / photo / `WOOD`; photo widens to full bleed on scroll |
| Portfolio | **timeline by year**: centre line, years on it, photos alternating L/R in varied sizes, dot travels in the work's colour; filters above |
| Work detail | name + `[wood] [year] [dimensions]`, short text, photos stacked large (full / pairs) on work-colour background; prev/next |
| Materials | grid of large square grain swatches (2–3 cols), name + `[character]`, detail on click |
| Navigation | minimal bar: logo · Portfolio · Materiály · O mne · Kontakt · `[SK]` · theme · Motion; hides on scroll down, returns on scroll up |
| Mobile nav | logo + "Menu" → full-screen menu (works without JS) |
| Mobile layouts | simplified: hero stacked BELI/photo/WOOD without scroll-widening; timeline with line on the left, photos full width, no parallax |
| Effects kept/added | clip-path photo reveal, parallax inside frame (desktop + full only), line-by-line text reveal, smooth scroll (desktop + full) |
| Removed | preloader, film grain, custom cursor, magnetic links, HeroScene (three.js) |
| Motion toggle | in the menu; default from auto-detection; choice in `localStorage` (convenience only, no cookie) |
| Photo guide | `docs/foto-navod.md` + one-line tip with link next to admin upload; includes a manual editing recipe (iPhone Photos / Lightroom Mobile). **No automatic colour edit on upload.** |
| Placeholder | flat surface (dark shade of the accent/tone) at the right aspect ratio + small `[čoskoro]` label |

Phase 3 builds hero/timeline/detail/materials pages from these; phase 2 records them in `DESIGN.md` and provides the primitives.

## 1. Tokens (`app/globals.css`, Tailwind v4 `@theme` + CSS variables)
Semantic names only; components never use hex.

| token | dark (default) | light | contrast on own bg |
|---|---|---|---|
| `--bg` | `#0C0A09` | `#E9E9E6` | — |
| `--surface` (placeholders, cards) | `#171412` | `#DFDFDA` | — |
| `--fg` | `#F1ECE8` | `#111111` | 16.8 / 15.5 |
| `--muted` | `#A8A29A` | `#5C5C56` | 7.8 / 5.5 |
| `--line` | `rgb(241 236 232 / .14)` | `rgb(17 17 17 / .2)` | decorative |
| `--accent` (lines, dots, ≥24 px type) | `#A55F2D` | `#A55F2D` | 4.0 / 4.0 → large/graphics only |
| `--accent-text` (small text, links) | `#C47A45` | `#8A4A20` | 5.9 / 5.6 ✅ AA |
| `--tone` | per work, falls back to `--accent` | same | set inline on a work |

Switched by `html[data-theme="light"]`; dark is the `:root` default. `::selection` = accent bg + fg. Radius 0 everywhere. Old `--ink/--linen/--lime/--rose` deleted.

**Type** (Uncut Sans variable via `next/font/local`, `adjustFontFallback`, weights 400 + 500, `display: swap`):
- `mega` `clamp(4.5rem, 17vw, 16rem)`, lh 0.85, tracking −0.05em — only for `BELI`/`WOOD` (no diacritics, not line-masked)
- `display` `clamp(3rem, 8vw, 8rem)`, lh **1.15** (CLAUDE.md rule for masked SplitText), tracking −0.04em
- `h2` `clamp(2rem, 4.5vw, 4rem)`, lh 1.15, −0.03em
- `lead` `clamp(1.25rem, 2.2vw, 2.25rem)`, lh 1.25, −0.02em (Dieste big paragraph)
- `body` `clamp(1.0625rem, 1.2vw, 1.25rem)`, lh 1.55, measure ≤ 65ch
- `label` `0.8125rem`, lh 1.3, `[brackets]`

**Space & layout:** 4 px base scale; gutter `clamp(1rem, 2.5vw, 2rem)`; section gap `clamp(6rem, 14vw, 14rem)`; full-bleed photos, no outer max-width (text blocks get measures, not the page). 12-column grid with gutter gap.

**Motion tokens:** ease `cubic-bezier(.16,1,.3,1)` (out-expo), `cubic-bezier(.76,0,.24,1)` (in-out); durations 200 / 600 / 1000 ms.

## 2. Fonts
- Add `public/fonts/uncut-sans/UncutSans-Variable.woff2` + `LICENSE.txt` (OFL) from `github.com/kaspernordkvist/uncut_sans`; record in `docs/licencie.md` (SPEC §14).
- `app/[lang]/layout.tsx` + `app/admin/layout.tsx`: `next/font/local` → CSS var `--font-sans`. Remove the Google Fonts `@import` (fixes CSP bug + GDPR IP leak). Drop Playfair / Inter / JetBrains Mono and `.font-display/.font-mono` utilities.

## 3. Motion module
- **`lib/motion.ts`** (pure, no React): `detectProfile(): "full" | "lite" | "reduced"`
  - `reduced`: `prefers-reduced-motion: reduce`, or user toggle = off
  - `lite`: `(pointer: coarse)`, width < 768, `hardwareConcurrency ≤ 4`, `deviceMemory ≤ 4`, `saveData`, or ~500 ms rAF probe < 45 fps
  - else `full`. User toggle "on" restores the *auto* level (never forces full on a weak device).
  - Feature table: smooth scroll + parallax = full; photo reveal + line reveal = full & lite (lite: shorter, no SplitText on body text); reduced = opacity fades ≤ 200 ms only.
- **`components/fx/MotionProvider.tsx`** + `useMotionProfile()`; writes `html[data-motion]`, listens to media-query changes and the toggle, and re-inits ScrollTrigger.
- **No-flash head script** (inline, CSP already allows `'unsafe-inline'`): reads `bw-theme` / `bw-motion` from `localStorage` in try/catch and sets `data-theme` / `data-motion` before paint. Without JS: dark theme, no motion.
- **Content visible without JS:** hidden start states exist only under `html[data-motion="full"|"lite"]` (set by JS), never in plain CSS.
- Refactor `components/fx/gsap.ts`, `reveal.ts` (→ `revealPhoto`, `revealLines`, `parallax` driven by `data-reveal` attributes), `SmoothScroll.tsx` (gate on profile), `app/[lang]/template.tsx`.
- **Delete** `Cursor.tsx`, `Magnetic.tsx`, `Preloader.tsx`, `HeroScene.tsx`, grain CSS, `.btn-sweep`; remove `three` from `package.json` if nothing else imports it.

## 4. Base components (`components/ui/`)
Each with detailed Slovak comments.
- `Container`, `Section` (gutter + section spacing, `full` bleed variant)
- `Heading` (`as` level decoupled from `size`: mega/display/h2), `Lead`, `Label` (renders `[…]`)
- `Photo` — `next/image` wrapper: required `aspect`, `alt` from the 4-language dict/data, `tone` → background while loading, `reveal` / `parallax` opt-in props; placeholder mode when `src` is empty or `/placeholder/…` → flat `--surface` tinted with tone + `[čoskoro]` label (`aria-label` in 4 langs). Replaces `public/placeholder/drevo.svg` usage (file kept until DB rows are cleaned in phase 4).
- `TextLink` (underline line animation, `--accent-text`), `Button` (outline, square, for filters/toggles)
- `Rule` (1 px `--line`, optional centre diamond as on Dieste)
- `Navbar` (rewrite: minimal bar, hide-on-scroll-down), `MobileMenu` (full screen; no-JS fallback via `<details>`), `ThemeToggle`, `MotionToggle` (both `role="switch"`, `aria-checked`, visible labels), `LanguageSwitcher` restyled to `[SK]`, `Footer` restyled.
- Dev-only preview page `app/[lang]/ukazka/page.tsx` (`notFound()` in production) showing every component in both themes; detector runs against it.

## 5. Colour from photos
- **`lib/photoColor.ts`** (server only, `sharp`): resize to 64×64, convert to HSL, take pixels with saturation > 0.2 and lightness 0.15–0.85, weight hue buckets (prefer warm 10–45°), return the dominant colour as `tone`. Derive `toneDeep` (for placeholder/loading surfaces, dark L≈18 %) and `toneText` (lightness pushed until ≥ 4.5:1 on both theme bgs). Fallback = global accent. Pure function `(buffer) → {tone, toneDeep, toneText}`, so phase 4 just calls it in the upload route.
- **`scripts/photo-tone.ts`** — `npx tsx scripts/photo-tone.ts <folder>`: prints the tone of each photo + the averaged warm colour → **proposal for the final global `--accent`** once Filip has 5+ own photos. Filip approves the value before it replaces `#A55F2D`.
- DB column `portfolio_items.tone varchar(7)` + `tone_manual boolean` and the admin override field are **phase 4** (with the baseline migration + `pg_dump`). In phase 2 components only accept `tone?` and fall back to the accent.
- Add `sharp` explicitly to `dependencies` (today it is only Next's optional dependency; Vercel needs it declared when the upload route uses it).

## 6. Photo guide — `docs/foto-navod.md`
Warm light (~3000–4000 K, daylight from a side window or warm lamp; no mixed light); dark or neutral matte background; same 3 shots per piece (whole piece front, 3/4 view, grain detail close-up) + 1 material swatch for species; aspect 4:5 (portrait) and 3:2 (landscape); no clutter, no people. **Editing recipe** for iPhone Photos and Lightroom Mobile (exposure, warmth, contrast, shadows, saturation — starting values, then "copy edits → paste" to all photos of one session). Pre-upload checklist. Honesty note: only colour/light corrections; if an AI tool changed content, say so in the description (SPEC §5/§14). Admin upload gets one dictionary line with a link to the guide (text in 4 langs; the link itself lands with phase 4 admin split — in phase 2 only the dict key + doc).

## 7. Old palette replacement
~600 occurrences in 29 files (`#0D1321 #FFEDDF #C5D86D #86615C`, `*-ink/linen/lime/rose`). Mechanical mapping: ink→`bg`/`fg` by role, linen→`fg`/`bg`, rose→`muted` or `accent`, lime→`accent-text` (removed entirely). Pages keep their current layout until phase 3 but render in the new palette and font. `app/admin/page.tsx` gets the same neutral tokens (admin stays dark-only). `lib/orderEmail.ts` (behind the sales flag) gets plain hex for e-mail clients — the only allowed hex outside `globals.css`.

## 8. Dictionaries (all 4 langs, `dictionaries/*.json`)
New keys: `common.soon` ([čoskoro]/[soon]/[demnächst]/[wkrótce]), `nav.menu`, `nav.close`, `nav.theme` (+ dark/light), `nav.motion` (+ on/off), `photo.placeholderAlt`, `admin.photoGuideTip`. Key parity check (`scripts/check-dict.ts`, planned for phase 3) is pulled forward into phase 2.

## 9. Privacy page addition (SPEC §14) — Filip, 2026-12-01
`/ochrana-udajov`, all 4 languages (`dictionaries/*.json` `privacy.*`): one short paragraph saying that the theme and motion toggles store the visitor's choice in the browser's `localStorage` under the keys `bw-theme` and `bw-motion`, **only on their device**: no cookie, nothing is sent to the server, and it can be removed by clearing site data. Lands with commit group 7 (dict keys), together with the toggles that create those keys.

## 10. Note for phase 6 (CSP) — Filip, 2026-12-01
The no-flash head script (§3) relies on the current CSP `script-src 'unsafe-inline'`. Phase 6 (CSP tuning) must replace it with a **nonce** (set in `proxy.ts`, read in the root layout) or a **SHA-256 hash** of the fixed script, then drop `'unsafe-inline'` from `script-src`. Also recorded in `docs/plans/2026-11-29-rekonstrukcia.md` phase 6.

## 11. Phase 3 task: hero "stir" (Filip, 2026-12-01)
Built in phase 3 together with the home hero (recorded in `DESIGN.md` → Layout / Motion). Moving the cursor over the hero photo gently distorts / "stirs" it (Vandana-like). Implementation choice in phase 3: an SVG `feTurbulence` + `feDisplacementMap` filter driven by pointer velocity (cheap, no new library) or a small WebGL shader on a canvas over the photo (smoother; `three` is removed in phase 2, so raw WebGL). Rules:
- Enabled only when `useMotionProfile() === "full"` **and** `(pointer: fine)`; off on touch, `lite`, `reduced` and when the Motion toggle is off → plain static photo (`next/image`, the LCP element stays a real `<img>`).
- Never delays LCP: the effect attaches after the image loads, in `requestIdleCallback`; pauses when the hero is off-screen (IntersectionObserver) and on `visibilitychange`.
- Subtle: the piece must stay recognisable; the distortion decays to zero within ~1 s after the cursor stops.
- Acceptance: no effect in touch/reduced/Motion-off emulation; ≥ 55 fps on a mid laptop; CLS unchanged.

## Files touched (representative)
`app/globals.css`, `app/[lang]/layout.tsx`, `app/[lang]/template.tsx`, `app/admin/layout.tsx`, `app/[lang]/ukazka/page.tsx` (new), `lib/motion.ts` (new), `lib/photoColor.ts` (new), `components/fx/*` (refactor/delete), `components/ui/*` (new), `components/Navbar.tsx`, `Footer.tsx`, `LanguageSwitcher.tsx`, palette sweep across `components/*.tsx` and `app/[lang]/**`, `dictionaries/*.json`, `public/fonts/uncut-sans/*`, `scripts/photo-tone.ts`, `scripts/check-dict.ts`, `docs/foto-navod.md`, `docs/licencie.md`, `DESIGN.md` (new), `package.json` (+sharp, −three).

## Commit order
1. `docs/plans/faza-2.md` + `DESIGN.md` (from approved decisions) → 2. tokens + font + palette sweep → 3. motion module + fx cleanup → 4. base components + Navbar/MobileMenu/toggles + preview page → 5. placeholder in `Photo` → 6. `photoColor` + script → 7. photo guide + licences + dict keys + privacy paragraph (§9) → 8. wiki update.

## Risks
- **Palette sweep regressions** on pages not yet redesigned → screenshot each page before/after in both themes; acceptable to look plain until phase 3, not broken.
- **Theme flash / hydration mismatch** → head script before paint; toggles read `data-*` on mount; `suppressHydrationWarning` on `<html>`.
- **Font CLS** → `next/font/local` + `adjustFontFallback`; check CLS < 0.1.
- **SplitText clipping diacritics** (Ľ Č Ż Ü) → lh ≥ 1.15 for masked lines; test string in preview page.
- **Accent contrast** (4.0:1) → never for text < 24 px; `--accent-text` instead. Detector + manual check.
- **`localStorage` may throw** (private mode) → try/catch, site works without it.
- **sharp on Vercel** → declare dependency; build check. `photoColor` not wired to upload until phase 4.
- **Removing three.js / fx files** breaks imports → `tsc` catches it; grep before delete.
- **Build needs DB** (prerender) → Filip runs `npm run build`.
- **Inline head script needs `'unsafe-inline'`** → accepted for now; removed in phase 6 via nonce/hash (§10).

## Acceptance
- `npx tsc --noEmit`, `npm run lint` clean; `npm run build` clean (run by Filip).
- `grep -rE '#0D1321|#FFEDDF|#C5D86D|#86615C|\blime\b|linen|fonts.googleapis'` over `app components lib` → only `lib/orderEmail.ts` hex.
- Network panel: no third-party requests (fonts from `/_next/static/media`).
- Impeccable detector clean on `/sk/ukazka` in both themes.
- Contrast table above re-measured in browser (AA for all text roles).
- DevTools: reduced-motion → no transforms, only fades; touch/390 px → no smooth scroll/parallax; CPU 6× throttle → `lite`; JS disabled → all content visible, dark theme, mobile menu opens.
- Theme + Motion toggles: keyboard operable, persist across reload, no flash.
- Glyph test string `ľĺŕťďňôä ąęłżźśćńó ßüö ĽČŻÜ` renders in Uncut Sans at `display` size without clipping.
- `scripts/photo-tone.ts` on 3 test images returns warm tones with `toneText` ≥ 4.5:1 on both backgrounds.
- 390 px and 2560 px look correct; SK/EN/DE/PL nav + toggles translated.
- `/ochrana-udajov` in all 4 languages mentions `bw-theme` / `bw-motion` in `localStorage` (no cookie, nothing sent to the server).

## Filip does manually
- Approve this plan → then approve the `DESIGN.md` text before commit 1.
- `npm run build` locally (needs DB) + browser check of the preview page.
- Photograph 5+ pieces per `docs/foto-navod.md`, run the edit recipe, then run `scripts/photo-tone.ts` on them (or give me the folder) → approve final `--accent`.
- After the phase: review the wiki update (`beliwood-plan-rekonstrukcie`, `beliwood-inspiracia`, `beliwood-log`).
