---
name: BELIWOOD
description: Personal portfolio of handmade solid-wood work; the photographs lead, type and colour stay out of their way.
colors:
  night: "#0C0A09"
  night-surface: "#171412"
  cream: "#F1ECE8"
  cream-muted: "#A8A29A"
  paper: "#E9E9E6"
  paper-surface: "#DFDFDA"
  ink: "#111111"
  ink-muted: "#5C5C56"
  brick: "#A55F2D"
  brick-light: "#C47A45"
  brick-deep: "#8A4A20"
  on-photo: "#F1ECE8"
  glass-dark: "rgb(0 0 0 / 0.30)"
  original-ink: "#0D1321"
  original-surface: "#141B2C"
  linen: "#FFEDDF"
  rose: "#86615C"
  rose-light: "#A27B76"
  lime: "#C5D86D"
typography:
  hero:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(3.75rem, 19.5vw, 26rem)"
    fontWeight: 500
    lineHeight: 0.8
    letterSpacing: "-0.05em"
  giant:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(4.5rem, 20vw, 16rem)"
    fontWeight: 500
    lineHeight: 0.85
    letterSpacing: "-0.05em"
  script:
    fontFamily: "Ephesis, cursive"
    fontSize: "calc(var(--hero-size) * 0.58)"
    fontWeight: 400
    lineHeight: 1
  display:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(3rem, 8vw, 8rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(2rem, 4.5vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  lead:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(1.25rem, 2.2vw, 2.25rem)"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(1.0625rem, 1.2vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  nav:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(1rem, 1.15vw, 1.0625rem)"
    fontWeight: 400
    lineHeight: 1.3
  label:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  sm: "0.5rem"
  md: "0.875rem"
  lg: "1.25rem"
  xl: "1.75rem"
  full: "9999px"
spacing:
  unit: "4px"
  gutter: "clamp(1rem, 2.5vw, 2rem)"
  section: "clamp(6rem, 14vw, 14rem)"
  section-phone: "3.75rem"
  nav-h: "5.5rem"
components:
  nav-link:
    backgroundColor: "transparent"
    textColor: "{colors.on-photo}"
    typography: "{typography.nav}"
    padding: "8px 0"
  nav-link-active:
    backgroundColor: "transparent"
    textColor: "{colors.on-photo}"
    typography: "{typography.nav}"
    padding: "8px 0"
  button-pill:
    backgroundColor: "transparent"
    textColor: "{colors.cream}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  glass-card:
    backgroundColor: "{colors.glass-dark}"
    textColor: "{colors.on-photo}"
    rounded: "{rounded.md}"
    padding: "20px"
  photo:
    backgroundColor: "{colors.night-surface}"
    rounded: "{rounded.lg}"
  photo-placeholder:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.cream-muted}"
    rounded: "{rounded.lg}"
---

<!-- Updated 2026-12-01 after Filip approved the prototype: palette NEW (black + brick), hero and navigation (TERRA / JAPAN references), rounded corners, Dieste motion. Updated 2026-12-08 (Filip, at Matej's wish): three themes, the original palette "Pôvodná" is the default; hero photo per theme; hero text on dark glass. Source of truth for values: app/globals.css. Updated 2026-12-09 (Filip): phone spacing (60 px step), stacked phone hero title, header as plain words (no pills, from 1280 px, Nav type size), Pôvodná hero dim 0.45. -->

# Design System: BELIWOOD

## Overview

**Creative North Star: "The Grain Archive"**

The site works like an archive of physical pieces: large photographs of the work and the wood, each one labelled quietly with what it is, what it is made of and when it was made. The photograph is the content. Type is large but calm, colour comes from the wood itself, and empty space gives each piece room. All pieces are by Matej; the site is run by Filip (PRODUCT.md).

Density is low. A screen usually holds one photograph or one sentence, rarely both at full strength. There are three themes (Filip 2026-12-08): **Pôvodná**, the original BeliWood palette (ink blue-black, linen, lime), is the default; **Tmavá** (warm near-black + brick) and **Svetlá** (cool paper) are a click away in a visible three-way toggle. Motion follows eladiodieste.com: a short intro on the first visit, text that slides away to the sides on scroll, and a timeline that reveals photographs as you reach them. It adapts to the device and can be switched off by the visitor.

Nothing reads as a shop: no prices, badges, call-to-action blocks or promotional language (PRODUCT.md, "Show, never sell").

**Key Characteristics:**
- Photo-led: the home page opens on a full-screen photograph under a transparent navigation.
- One typeface (Uncut Sans) at very different sizes, plus one decorative script word (Ephesis) in the hero.
- Three themes: Pôvodná (ink + linen + lime, default), Tmavá (near-black + brick), Svetlá (paper + brick).
- Softly rounded: pill buttons and filters, rounded photos and cards (the header is plain words); hairline rules, no shadows.
- Metadata in square brackets: [Orech] [2025] [120 × 60 cm].

## Colors

Three themes, set on `<html data-theme>` before the first paint and remembered only in the visitor's browser. **Pôvodná** (the original ink / linen / lime / rose palette, brought back on 2026-12-08 at Matej's wish) is the default: it applies without the attribute, so also without JavaScript. **Tmavá** (`data-theme="dark"`, warm near-black + brick, chosen 2026-12-01) and **Svetlá** (`data-theme="light"`, cool grey paper + brick) stay. The admin always uses Tmavá. Components use only tokens (`--bg`, `--fg`, `--accent`, …), never theme colours directly.

### Pôvodná (default)
- **Original Ink** (`original-ink`): background.
- **Original Surface** (`original-surface`): placeholders and loading surfaces (one step lighter ink).
- **Linen** (`linen`): primary text (16.3:1) and text over photographs.
- **Lime** (`lime`): the accent, replacing brick one for one — lines, markers, links, small accent text (11.9:1), "Wood" in the logo, the growth-rings edge, focus rings, the active theme option. **Lime only in Pôvodná.** Lime and linen are never placed on each other (1.4:1); text on a lime fill is Original Ink.
- **Rose** (`rose`): decoration only (hairlines, edges); on ink it reaches only 3.4:1, so **never text**.
- **Rose Light** (`rose-light`): secondary text and metadata (5.0:1 on the background, 4.6:1 on the surface).

### Primary
- **Fired Brick** (`brick`): the global accent for lines, markers and type of 24 px or more. Contrast on both backgrounds is about 4.0:1, so it is **never used for small text**. The value may still be retuned from Matej's photographs (`scripts/photo-tone.ts`, Filip approves).
- **Lit Brick** (`brick-light`): accent for small text and links on the dark theme (5.9:1).
- **Deep Brick** (`brick-deep`): accent for small text and links on the light theme (5.6:1), and the **accent fill** with cream text in Tmavá and Svetlá (active theme option, text selection; 5.8:1 — cream on Fired Brick would be only 4.2:1).

### Work Tone (per piece)
Each work can carry its own **tone**, computed from its photograph (admin, phase 4). It tints the photo's loading surface and the timeline marker for that piece and falls back to Fired Brick.

### On Photo
- **On Photo** (`on-photo`): text over a photograph (hero, glass card, navigation over the hero) is light (linen in Pôvodná, cream in Tmavá and Svetlá) — **except the light hero**: in Svetlá, when a photo is chosen for it in the admin, the hero is light and the same tokens flip (see below).
- **Light Glass** (Svetlá light hero only): Paper at 70 % with background blur, the counterpart of Dark Glass behind ink text.
- **Dark Glass** (`glass-dark`, black 30 % with background blur): behind the hero card, the hero's side texts and `[Slovensko]`, and hover captions, so light text stays readable over any photograph — also a bright one like the meadow in Pôvodná (measured ≥ 4.97:1 for 95 % of the area on the bright sky, ≥ 5.1:1 everywhere behind the hero columns).

### Neutral
- **Workshop Night** (`night`): dark theme background.
- **Night Surface** (`night-surface`): placeholders, loading surfaces and not-yet-revealed timeline photos.
- **Shaving Cream** (`cream`): primary text on dark (16.8:1).
- **Sawdust** (`cream-muted`): secondary text and metadata on dark (7.8:1).
- **Paper** (`paper`): light theme background.
- **Paper Surface** (`paper-surface`): placeholders on light.
- **Ink** (`ink`): primary text on light (15.5:1).
- **Pencil** (`ink-muted`): secondary text on light (5.5:1).
- **Hairline**: rules and dividers, foreground at 14 % (dark) or 20 % (light) opacity.

### Named Rules
**The Wood Sets the Colour Rule.** Colour on a page comes from the wood photographs: the global brick and each work's tone. No other hues are introduced.

**The Large Brick Rule.** Fired Brick is for graphics and type of 24 px or more. Small text uses Lit Brick or Deep Brick.

**The Still Text Colour Rule.** Text colour is never animated (no `color` transitions). Hover changes text colour instantly; only backgrounds, borders, opacity and transforms transition (utility `transition-surface`). A stuck colour transition once left links black in Chrome.

## Typography

**Display and body:** Uncut Sans (self-hosted variable woff2, SIL OFL 1.1).
**Decorative script:** Ephesis (self-hosted, SIL OFL 1.1), **one short word in the hero only** ("masív" / "solid wood" / "Massivholz" / "lite drewno"). Filip chose it explicitly as the one exception to the single-typeface rule.

**Character:** A single soft grotesk carries everything, so hierarchy comes only from size, weight (400/500) and space. The script word adds one handwritten note, like "cotta" in the TERRA reference. Both fonts cover Slovak, Polish and German.

### Hierarchy
- **Hero** (500, up to 26 rem, lh 0.8): only BELIWOOD across the hero photograph, about 90 % of the width.
- **Giant** (500, up to 16 rem, lh 0.85): the split "Napíš / mi." in the contact scene, page titles, "40 / 4" and the next-work name. Words never break or hyphenate: the size is capped so the **longest word fits the screen** (`fitGiant`: width ÷ (letters × 0.6 em)), so "Datenschutzerklärung" shrinks instead of overflowing.
- **Script** (Ephesis, 0.58 × hero): the decorative word below the end of BELIWOOD, never touching the letters.
- **Display** (400, 3–8 rem, lh 1.15) and **Headline** (400, 2–4 rem, lh 1.15): titles; line height at least 1.15 so masked line reveals do not clip Ľ, Č, Ż or Ü.
- **Lead** (400, 1.25–2.25 rem, lh 1.25): one large paragraph per page.
- **Body** (400, ~17–20 px, lh 1.55, max 65ch): descriptions.
- **Nav** (400, 16–17 px, fluid `clamp(1rem, 1.15vw, 1.0625rem)`): every word of the header — links, language, theme, Motion — one comfortable size (Filip 2026-12-09, no tiny labels).
- **Label** (500, 13 px): metadata in square brackets, captions, pills outside the header.

### Named Rules
**The Normal Case Rule.** Headings use normal sentence case. Capitals only for proper names and the BELIWOOD wordmark.

**The Bracket Rule.** Metadata is written as `[value]` in the label style.

**The One Script Word Rule.** Ephesis appears once per page at most, on one short word, never on text meant to be read.

## Layout

Full-width pages with a fluid gutter (`spacing.gutter`) and no outer max-width; text blocks are limited by their measure instead. Sections are separated by large vertical space (`spacing.section`) on a 4 px base unit; **on a phone (< 768 px) one 60 px step (`spacing.section-phone`)** instead of the 96–224 px, the same step between every pair of sections (the contact section and the growth-rings scene take their natural height there instead of a full screen, and nothing is reserved after the last stacked selected work); the gap after the hero is short (about 2.5–3.5 rem) because the hero itself fills the screen.

Home page scenes:
1. **Hero:** a full-screen photograph in a softly rounded frame (`rounded.xl`, 8–12 px inset), with the navigation transparent over it. BELIWOOD spans the width; an optional **cut-out PNG** of the photo's subject (same canvas size) sits above the letters so the subject overlaps only the **bottom third** of them (depth like the JAPAN / TERRA references). The script word sits under the end of the word. **On a phone (< 768 px, Filip 2026-12-09)** the pen would cross the title ("BEL  VOOD") and splitting the title around it looked cheap, so the title is **stacked, big and in front of the cut-out**: BELI over WOOD, each as large as the width allows (`(100vw − 44 px) / 2.92`), "masív" under the end of WOOD; by default the pen stays behind the letters and shows around them. **The pen goes in front of the title only when it would hide at most 35 % of the width of every single letter** (the page measures this on the real cut-out; like the desktop depth effect); otherwise the title stays in front. With the current pen photo it hides "L" 81–91 %, "E" up to 50 % and the first "O" up to 65 % at 320–430 px, so the title stays in front there (an 85 px pen cannot avoid covering more than a third of 40–60 px letters). No shadow, no glass, only the existing tokens. It is pure CSS over the static class `.hero-home` (no attribute that script adds, so the server and browser HTML match). In the light hero (Svetlá, ink title) the title gets a subtle paper-coloured outline (`-webkit-text-stroke: 0.03em` in `--bg`, painted outside the fill) so ink letters crossing the dark pen don't merge with it. Desktop is unchanged. **Hero dim (Filip 2026-12-09):** the flat dark layer over the photo is **0.45 in Pôvodná only** (so the header words over the pale sky reach at least 4.5 : 1; the cut-out is darkened to match, brightness 0.55), 0.30 in Tmavá and Svetlá, none in the light hero. Bottom-left: a glass card with `[Drevo] [Rok] [Rozmery] [Kategória]`; bottom-right: two short columns of text and "Scroll" together in **one dark-glass panel** (`rounded.md`, bottom aligned with the card); top-left `[Slovensko]` in a small glass pill.
   - **Light hero** (Svetlá, 2026-12-08): Svetlá has its own light photograph (the pen in a bright white living room). Over it the hero switches to **ink text** (`#111111`: BELIWOOD, the script word, `[Slovensko]`, the card, the bottom panel and the header with its logotype "Beli") on **Light Glass**, and the photograph is **not darkened** (the cut-out keeps full brightness). It applies only in Svetlá and only when a hero photo is chosen for it (otherwise Svetlá falls back to the dark desk photo and keeps light text). Implemented by flipping tokens (`--on-photo`, `--glass`, `--glass-nav`, `--hero-dim`, `--hero-bright`) under `[data-light-hero]` and `header[data-over-light-hero]`. On a desktop the script word moves left by 0.4 × the title size so it stays off the dark fireplace opening. The chosen Svetlá photo should be light: the flip assumes it.
   - **Photo per theme** (2026-12-08): each theme can show a different photograph of a work, each with its own cut-out (chosen in the admin → Domov); Pôvodná shows the pen on a meadow (its green matches lime), Tmavá the pen on the desk, Svetlá the pen in a living room. Switching the theme swaps photo, cut-out and card in place — no reload, no layout shift. Only the active theme's photo loads first; the others load in the background after the page has loaded, except with Save-Data or a slow connection (then on switch).
2. **Intro paragraph** in the headline size, revealed line by line.
3. **Growth rings** (Filip 2026-12-07, replaces the species marquee): a log cross-section filling the screen. The BeliWood logo (Pôvodná: linen "Beli" + lime "Wood"; Tmavá: cream + brick; Svetlá: ink + brick; always on a transparent background) sits in a circle in the centre with a thin accent edge (lime / brick), fitted inside the circle with a margin, surrounded by irregular hairline rings; the species name (with `[character]` when it exists) runs around one or more rings, each ring a link to `/materialy/[druh]`. With one species its name appears on two rings (inner in foreground colour, outer muted); every further species gets its own ring. A `[Materiály]` label at the top left links to the overview. The composition is a square sized to the smaller of the free width and height, so it never overflows on a phone.
4. **Selected work:** on desktop with full motion a pinned scene, one work per screen: title + `[wood] [year]` + pill link on the left, photo on the right, both vertically centred, a 01–05 progress list at the bottom. Elsewhere aligned photo + title pairs (desktop: title at the photo's bottom edge; mobile: photo above title).
5. **Timeline teaser** (Dieste): thin centre line with a travelling square marker, years on the line, photographs in a stepped mosaic touching the line from both sides; mobile: line on the left, photos full width.
6. **About:** "Ahoj, som Matej." overlapping the portrait.
7. **Contact:** the giant split "Napíš mi." and one e-mail row with a copy button.

Other pages (Filip 2026-12-01, phase 3):
- **Page title** (portfolio, materials, species, privacy): giant title under the navigation, letters assemble like BELIWOOD, a muted `[count]` label at its baseline (`[12 diel]`, plural forms per language); filters sit right under it.
- **/portfolio:** filter pills (Všetko · Nábytok · Doplnky · Objekty), then the full timeline with a **year rail** on the left (desktop only): a short list of years that stays on screen, the current year bright, anchors work without JavaScript. Works without a year are grouped together; on the line their group shows the shared wood (or nothing), never `[bez roku]` (the year rail lists it as "Ďalšie" / Other / Weitere / Pozostałe, without brackets, like the years). Captions show `[year]`, else `[wood]`, else nothing; `[čoskoro]` only on empty placeholder slots.
- **/portfolio/[id]:** a landscape first photograph fills the rounded frame (`rounded.xl`; mobile 4:5) with the glass card at the bottom left holding the name as the page heading; a portrait first photograph gets a portrait frame (at most 85svh tall) with the card beside it on desktop (plain, no glass) and on the photo on mobile; below, a back pill, the description in lead size and further photographs in frames that follow each photo (the first one full width only if it is landscape, then pairs); at the end a small "← Predošlé" link and the next work's name in giant type.
- **/materialy:** square grain swatches in 1 / 2 / 3 columns, species name in headline size with `[character]` at its right; **/materialy/[druh]:** page title, 3:2 grain photograph, text, "Diela z tohto dreva" as 4:5 photographs.
- **/o-mne:** the about scene as the page heading, a second paragraph, then "Ako pracujem" as three columns `[01]` `[02]` `[03]` under a hairline.
- **/kontakt:** the contact scene as the whole page.
- **/ochrana-udajov:** a reading layout: contents list on the left (desktop, stays on screen), text column up to 65ch with section headings `[01] Title` in headline size above hairlines.
- **404:** giant "40" left and "4" right (like "Napíš / mi."), the message and a pill back home.
- **Empty or failed data:** one calm sentence in lead size and muted colour, in square brackets (`Note`); never an error box.

## Elevation & Depth

No shadows. Depth comes from the photograph itself: the cut-out subject in front of the hero type, frosted dark glass behind light text over photos, and scroll-linked scale and parallax (full motion only).

**The No Shadow Rule.** No `box-shadow` or glow anywhere; separation comes from space, hairlines and glass.

## Shapes

Softly rounded everywhere (Filip 2026-12-01: "square design" rejected). One radius scale:
- `rounded.sm` (0.5 rem): small labels and tags.
- `rounded.md` (0.875 rem): cards (hero glass card, e-mail row).
- `rounded.lg` (1.25 rem): photographs.
- `rounded.xl` (1.75 rem): the hero frame.
- `rounded.full`: pills (buttons, filters, captions) and round markers — **not the header**, which is plain words; the timeline marker is a small square with 2 px corners.

Every photo frame has a known aspect ratio before the image loads, so nothing shifts. The ratio is either fixed by the layout or taken from the photo itself (see Photo → Framing).

## Components

### Navigation (TERRA reference)
**Plain words, no pills, circles, dots or borders anywhere in the header** (Filip 2026-12-09, reference: a travel site with a centred logotype and airy plain links).
- **Desktop (from 1280 px):** the links on the left (Portfólio, Materiály, O mne, Kontakt), the **BeliWood logotype in the centre** exactly as before (no pill behind it: "Beli" in the header's text colour, "Wood" in lime in Pôvodná and brick in Tmavá and Svetlá, 1.5 × the nav size), and on the right "SK EN DE PL", "Pôvodná Tmavá Svetlá" and "Pohyb". All in the **Nav** size, 32 px between groups, in an **88 px row** (`spacing.nav-h`); the side padding is one gutter plus the hero frame inset — **44 px on a desktop, 24 px on a phone** — so the words sit a gutter inside the hero frame, and the text is centred 44 px from the top. **Active item = a thin underline** (current page, current language, current theme, Pohyb when on); the others are not dimmed (dimming made them fail contrast). Pohyb off = dimmed, not underlined. Below 1280 px the row would run into the logotype, so tablets and narrow windows use the phone header.
- **Over the hero photo:** the header is fully transparent and relies on the hero's flat dim layer; text is `on-photo`. Header words reach at least 4.5 : 1 in Pôvodná (4.6 on a desktop, 5.4 on a phone), Tmavá 9.9, Svetlá 7.1 (measured on the real photos). **After scrolling off the hero** (header returns on scroll up) a **flat bar** in the page colour at 90 % with blur sits behind it, so bare text never sits over content; at the very top of a plain page it is transparent. No gradients, no shadows.
- Hides on scroll down, returns on scroll up.
- **Phone:** the logotype on the left and a plain "Menu" word with two thin lines on the right (no pills), opening a full-screen menu of large plain words (the current page underlined, then language, theme and Pohyb as words); works without JavaScript (`<details>`). The menu is an **opaque** panel in the theme background (no glass, no hero showing through) covering the whole screen (`100dvh`), rendered into `<body>` (a portal, so no transformed ancestor can clip or de-fix it on iOS) with the logotype and "Zavrieť" above it (without JavaScript it stays inside the `<details>`), and while it is open the page behind is **locked** (the body is pinned and the scroll position restored exactly on close; without JavaScript the page's scroll is disabled by CSS). The header never hides while the menu is open. It closes on Escape, on a link tap, on Back, when the page is hidden (pagehide) and when the window grows past the breakpoint.

### Brand marks
- **Logotype** (one line; the header draws it inline, coloured by the theme): `public/brand/beliwood-logo-povodna.svg` linen + lime, `beliwood-logo.svg` cream + brick, `beliwood-logo-svetla.svg` ink + brick. Transparent background.
- **Stacked logo** (Beli over Wood): `public/brand/beliwood-znak-povodna-pruhladna.png` (linen + lime), `beliwood-znak-tmava.png`, `beliwood-znak-svetla.png` — the centre of the growth-rings scene, one per theme. The **site icons** (browser tab, home screen) cannot follow the visitor's theme, so they use the default Pôvodná: linen + lime on Original Ink.
- Sources: `public/brand/beliwood-znak.png` (new palette), `beliwood-znak-povodna.png` and `beliwood-logo-povodna-pilulka.png` (original palette), `public/logo.svg` (shapes of the logotype). Everything is generated by `scripts/brand-logo.ts`.

### Buttons and Links
- **Pill:** 1 px border, label type, 8 × 16 px padding; hover strengthens the border. Never a call-to-action.
- **Text links** inherit their colour; a link reset outside CSS layers keeps them readable even if a browser extension injects its own link styles.

### Photo
- Known aspect ratio, rounded (`rounded.lg`), work-tone surface while loading, alt text in all four languages.
- **Framing (phase 4b, Filip 2026-12-02).** One calculation (`lib/photoFrame.ts`) is shared by the site and the admin preview:
  - **Frame follows the photo** (timeline, /portfolio, detail gallery, next-work card, first detail photo when portrait): portrait → 3:4 (4:5 for wider portraits), near-square → 1:1, landscape → 4:3 or 3:2. Extreme ratios are clamped to the tallest (3:5) or widest (16:9) frame. These frames **always crop** (cover) around the focal point, never side bars; a 1:2 pen is cropped top and bottom.
  - **Fixed large frames** (hero full-bleed, Vybrané práce stage filling the right column, first detail photo when landscape): cover with the focal point. Only for truly extreme ratios (photo vs frame ratio beyond 2.5 on Vybrané práce, 2.4 on the detail page) does the **whole photo** sit on a **blurred copy of itself** (a tiny pre-blurred image made on upload, no live CSS blur). The hero is always cover.
  - **Timeline sizes by area:** portrait frames are narrower and landscape frames wider so they look equally large; every timeline frame is at most 70svh tall; the small/large width rhythm and alternating sides stay.
  - **Vybrané práce stage:** the frame's height is the space between the "Vybrané práce 01/05" row and the bottom bar (about 20–24 px gap on each side), the full column width; the title block stays above the bar; titles never hyphenate, long titles (> 18 characters) are 20 % smaller.
- **Placeholder:** flat surface with a small `[čoskoro]` label, never a fake texture.
- **Dev samples** (only in `next dev`): CC0 photographs labelled `[ukážka]`, never shipped (docs/ref/ukazky-zdroje.md).

### Glass Card (hero, work detail)
- Dark glass, `rounded.md`, 20 px padding, light text; work name, bracket metadata (only filled values on a real work) and an optional pill link to the work. On the work detail the name is the page's `h1`.

### Filter Pills
- Plain links (`?kategoria=`), one row that scrolls sideways on mobile; the active filter is a filled pill (`fg` on `bg`), the others outlined.

### Next Work
- Hairline, `[Ďalšie dielo]` label, the name in giant type with an arrow; in full motion with a mouse a small 4:5 photograph of that work follows the cursor behind the text (`rounded.lg`, no shadow). The system cursor always stays.

### Admin (Operate mode, phase 4)
- Dark only, same tokens as the site; the interface recedes and the work leads. No decorative motion — only state (150–250 ms), reduced motion respected.
- **Navigation:** on a phone a tab bar fixed to the bottom (Diela · Materiály · Domov · Účet, drawn icons + text, safe-area aware); from `md` a left sidebar with the same items as pills.
- **Type:** fixed sizes, not fluid: `ui-sm` 14 px (hints, meta), `ui` 16 px (body, inputs), `ui-lg` 22 px (page title). Inputs are 16 px so phones do not zoom, 48 px high; every tap target is at least 44 px.
- **Fields:** the label sits above the field and stays visible; hint and error underneath (`aria-describedby`); errors use Lit Brick text, never a red box.
- **Buttons:** pills only — primary (filled `fg`), secondary (outline), danger (outline in Lit Brick). The same Save button everywhere, sticky at the bottom of editors above the tab bar.
- **Lists:** rows with a 56 px thumbnail, name, `[group] [year]`, a status pill (verejné / koncept / archív); hairline dividers, no cards.
- **Photos:** 2–4 column grid of square thumbnails; first = "Hlavná fotka" label; a drag handle (pointer events, works with a finger) plus up / down arrows and "Nastaviť ako hlavnú"; per-photo progress bar and retry while uploading.
- **Photo framing:** per photo Auto / Výrez / Celá fotka (Auto by default, nothing to set) and a focal point set by tapping the photo; a live preview grid of every place (hero, Vybrané práce, timeline, card, detail, gallery) with a phone / desktop switch, rendered by the same component as the site. "Celá fotka" only affects fixed frames.
- **Tone:** five round swatches from the cover photo (selected = `fg` ring) and a Reset pill. **Cut-out (per photo since 2026-12-08):** a row of photo thumbnails (a dot marks photos that have a cut-out), then for the chosen photo a live hero preview, drag, two-finger pinch and a slider; a cut-out on the photo's own canvas is placed at 50 / 50 / 100 % on upload.
- **Domov → hero per theme:** three pickers (Pôvodná / Tmavá / Svetlá), each "Predvolené" (the main photo of the chosen hero work) or any photo of a published work, grouped by work.
- **Languages:** one field with SK · EN · DE · PL tabs; a dot marks a filled language; Slovak is required.

### Toggles
- **Theme:** three plain words, Pôvodná · Tmavá · Svetlá; the current one underlined. Real radio buttons (arrow keys move the choice, the group has a hidden "Téma" legend).
- **Motion:** the plain word "Pohyb" as a switch (`role="switch"`): on = underlined, off = dimmed; a hidden "zapnutý / vypnutý" tells screen readers. Both choices stay in the visitor's browser only.

### Motion (eladiodieste.com, measured)
Three profiles: **full** (desktop with a mouse and enough performance), **lite** (touch, narrow screen, weak hardware: simple fades only), **reduced** (system setting or Motion off: nothing moves). Without JavaScript everything is visible; every hidden start state exists only while a profile is set and has a CSS fail-safe.

In **full** only:
- **Hero intro** (once per session): black frame → a small photograph in the centre grows to fill the frame; BELIWOOD's letters appear stretched tall and narrow and settle into shape one by one; then the script word is "written" left to right and the card fades in.
- **Hero on scroll:** BELI slides out up and to the left, WOOD and the script word to the right; the photograph stays and zooms in slightly; card and labels fade out.
- **Growth rings:** pinned for about one extra screen (0.5 screen per species, at most 2.5); with the scroll the logo circle grows and the rings grow outward from the centre one by one. Independently of the scroll, the name rings keep turning slowly while the scene is on screen and the tab is visible — alternate directions, a different speed each (about 2–4°/s); scrolling adds a short burst of speed that eases back. Lite: rings turn at half speed with no burst and the scene fades in once instead of pinning; reduced: everything stands still. Only the rings' `transform` changes per frame.
- **Selected work:** pinned, one work per screen, title letters scramble, the photo reveals bottom-up, the progress list fills.
- **Timeline:** the square marker travels down the line and the line above it brightens; the current year is bright and the others dim (on a phone the year is the row heading only; the small label beside the marker is desktop-only, so a year shows once); a not-yet-reached photograph is a dark surface that the photo fills from top to bottom; hovering a photograph dims the others, scales it to 0.97 and shows its title beside it in a glass pill.
- **Page titles, about heading:** letters assemble (stretched → settle, staggered); lite: fade.
- **Contact:** "Napíš" slides in from the left and "mi." from the right with the scroll, then the e-mail row rises; the copy button pulses gently on hover.
- **Work detail:** the first photograph zooms to 1.06 with the scroll; later photographs reveal bottom-up once. **Grids** (swatches, related works, "Ako pracujem") rise 24 px and fade in, row by row.
- **Swatches:** hovering zooms the grain to 1.06 inside its frame.
- **404:** "40" arrives from the left, "4" from the right.
- **Page transition:** the new page fades in and lifts 16 px in about 0.35 s; it never blocks interaction (reduced: fade only).
- **Photos stay still under the cursor** (Filip 2026-12-02: the cursor "stir" / WebGL displacement of photos was removed everywhere). The only WebGL left is the faint line pattern behind "Napíš mi." (not a photo), which bends under the cursor in full motion with a mouse; without WebGL it is simply absent.
- Smooth scrolling (GSAP ScrollSmoother); only transform, opacity and clip-path are animated.
- Easing out-expo `cubic-bezier(.16,1,.3,1)`; durations 200 / 600 / 1000 ms; the intro takes about 2.5 s.

## Do's and Don'ts

### Do:
- **Do** open with a full-screen photograph and let BELIWOOD cross it, with the subject overlapping only the bottom third of the letters.
- **Do** write metadata as `[Orech] [2025] [120 × 60 cm]`.
- **Do** keep the header as plain words (no pills, borders or backgrounds) and measure its contrast on every hero photo (≥ 4.5 : 1).
- **Do** put light text over photos on dark glass; the one exception is the light hero in Svetlá (ink text on light glass, photo not darkened).
- **Do** keep every motion effect optional and adapted to the device profile, with content visible without JavaScript.
- **Do** check every text colour against AA (4.5:1) in all three themes, over the brightest and the darkest hero photo (large type: 3:1).
- **Do** keep giant words whole: size them to fit (`fitGiant`) instead of hyphenating.

### Don't:
- **Don't** show prices, stock, "order", "made to measure" or any shop-like element (PRODUCT.md).
- **Don't** use Fired Brick for text under 24 px, or Rose for any text.
- **Don't** use lime outside the Pôvodná theme, or lime and linen on each other.
- **Don't** animate text colour; use `transition-surface`.
- **Don't** add shadows, gradients or film grain.
- **Don't** use a third typeface, or Ephesis on anything but the one hero word.
- **Don't** add a preloader, custom cursor or magnetic effects.
- **Don't** ship stock or inspiration-site images; dev samples stay local and labelled `[ukážka]`.
