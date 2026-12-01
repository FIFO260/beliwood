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
typography:
  mega:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "clamp(4.5rem, 17vw, 16rem)"
    fontWeight: 400
    lineHeight: 0.85
    letterSpacing: "-0.05em"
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
  label:
    fontFamily: "Uncut Sans, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  none: "0"
spacing:
  unit: "4px"
  gutter: "clamp(1rem, 2.5vw, 2rem)"
  section: "clamp(6rem, 14vw, 14rem)"
components:
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.cream}"
    rounded: "{rounded.none}"
    padding: "10px 16px"
  text-link:
    textColor: "{colors.brick-light}"
    typography: "{typography.body}"
  photo-placeholder:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.cream-muted}"
    rounded: "{rounded.none}"
---

<!-- DECIDED, NOT YET IMPLEMENTED: every value below was chosen with Filip in the phase 2 question rounds (2026-11-30, docs/plans/faza-2.md). Re-run /impeccable document after phase 2 commit 4 to check it against the shipped code and write .impeccable/design.json. -->

# Design System: BELIWOOD

## Overview

**Creative North Star: "The Grain Archive"**

The site works like an archive of physical pieces: large photographs of the work and the wood laid out on a dark wall, each one labelled quietly with what it is, what it is made of and when it was made. The photograph is the content. Type is large but calm and never decorative, colour comes from the wood itself, and empty space gives each piece room.

Density is low. A screen usually holds one photograph or one sentence, rarely both at full strength. The dark theme is the default because warm-lit wood reads best against near-black; a cool paper theme is available through a visible toggle. Motion reveals photographs and text as you reach them and then stops. It adapts to the device and can be switched off by the visitor.

Nothing reads as a shop: no prices, badges, call-to-action blocks or promotional language (PRODUCT.md, "Show, never sell").

**Key Characteristics:**
- Photo-led: full-bleed and large-block photographs, text as a supplement.
- One typeface (Uncut Sans) at very different sizes; normal case, tight tracking.
- Black + brick: warm near-black base, brick/brown accent taken from wood photos.
- Square corners, hairline rules, no shadows.
- Metadata in square brackets: [Orech] [2025] [120 × 60 cm].

## Colors

A warm near-black and a cool grey paper, each paired with one brick/brown accent that is provisional until it is retuned from Filip's own photographs.

### Primary
- **Fired Brick** (`brick`): the global accent. Used for lines, the timeline dot, selection and type at 24 px or larger. Contrast on both backgrounds is about 4.0:1, so it is **never used for small text**. The value is temporary: `scripts/photo-tone.ts` proposes the final one from Filip's photos, and Filip approves it.
- **Lit Brick** (`brick-light`): accent for small text and links on the dark theme (5.9:1).
- **Deep Brick** (`brick-deep`): accent for small text and links on the light theme (5.6:1).

### Work Tone (per piece)
Each work carries its own **tone**, computed from its photograph at upload time and editable in the admin. It tints the photo's loading surface, the timeline dot and hover states for that piece only, and falls back to Fired Brick. A derived text variant is always pushed to at least 4.5:1 against both backgrounds.

### Neutral
- **Workshop Night** (`night`): dark theme background.
- **Night Surface** (`night-surface`): placeholders and loading surfaces on dark.
- **Shaving Cream** (`cream`): primary text on dark (16.8:1).
- **Sawdust** (`cream-muted`): secondary text and metadata on dark (7.8:1).
- **Paper** (`paper`): light theme background.
- **Paper Surface** (`paper-surface`): placeholders and loading surfaces on light.
- **Ink** (`ink`): primary text on light (15.5:1).
- **Pencil** (`ink-muted`): secondary text on light (5.5:1).
- **Hairline**: rules and dividers, foreground at 14 % (dark) or 20 % (light) opacity.

### Named Rules
**The Wood Sets the Colour Rule.** Colour on a page comes from the wood photographs: the global brick and each work's tone. No other hues are introduced.

**The Large Brick Rule.** Fired Brick is for graphics and type of 24 px or more. Small text uses Lit Brick or Deep Brick.

## Typography

**Display Font:** Uncut Sans (with Arial-metric fallback)
**Body Font:** Uncut Sans
**Label Font:** Uncut Sans

**Character:** A single soft grotesk carries everything, so the voice stays calm and hierarchy comes only from size, weight (400/500) and space. Self-hosted variable woff2 under SIL OFL 1.1, with full Slovak, Polish and German coverage.

### Hierarchy
- **Mega** (400, 4.5–16 rem, lh 0.85): only the split name BELI / WOOD in the home hero. Never line-masked, never used for words with diacritics.
- **Display** (400, 3–8 rem, lh 1.15): page and work titles. Line height stays at least 1.15 so masked line reveals do not clip Ľ, Č, Ż or Ü.
- **Headline** (400, 2–4 rem, lh 1.15): section titles and timeline years.
- **Lead** (400, 1.25–2.25 rem, lh 1.25): one large introductory paragraph per page, Dieste-style.
- **Body** (400, ~17–20 px, lh 1.55, max 65ch): descriptions.
- **Label** (500, 13 px): metadata in square brackets, filters, nav items.

### Named Rules
**The Normal Case Rule.** Headings use normal sentence case. Capitals are reserved for proper names and the BELI / WOOD wordmark.

**The Bracket Rule.** Metadata is written as `[value]` in the label style, never as pills, badges or capitals with tracking.

## Layout

Full-width pages with a fluid gutter (`spacing.gutter`) and no outer max-width; photographs may bleed edge to edge, and text blocks are limited by their measure instead. A 12-column grid with gutter-sized gaps places photographs in varied sizes. Sections are separated by large vertical space (`spacing.section`) on a 4 px base unit.

Page patterns (built in phase 3):
- **Home hero:** BELI at top left, WOOD at bottom right, the strongest work photo between them; it widens to full bleed on scroll. Moving the cursor over the photo gently distorts ("stirs") it (see Motion). On mobile it is stacked BELI / photo / WOOD with no scroll effect and no distortion.
- **Portfolio:** a timeline by year. A hairline down the centre carries the years, photos of varied sizes alternate left and right, a dot in the work's tone travels along the line, and filters sit above. On mobile the line sits on the left and photos are full width.
- **Work detail:** title, `[wood] [year] [dimensions]`, short text, then photos stacked large (full width or pairs) on the work-tone surface, with previous/next at the end.
- **Materials:** a 2–3 column grid of large square grain swatches with name and `[character]`.

## Elevation & Depth

Flat. There are no shadows. Depth comes from photographs overlapping the grid, hairline rules and the parallax movement of a photo inside its frame (desktop, full motion only).

**The No Shadow Rule.** No `box-shadow` or glow anywhere; separation comes from space and hairlines.

## Shapes

Square corners everywhere (radius 0): photos, buttons, toggles and menus. Rules are 1 px hairlines; a divider may carry a small centred diamond. Photographs are clipped to fixed aspect ratios (4:5 portrait, 3:2 landscape, 1:1 swatches) so nothing shifts while images load.

## Components

### Buttons
- **Shape:** square (0).
- **Outline:** transparent background, 1 px hairline border, label type. Used for filters and toggles, never as a call-to-action.
- **Hover / Focus:** the border moves to full foreground; focus shows a 2 px outline in the accent-text colour with offset.

### Text Links
- Accent-text colour; a 1 px underline draws in from left to right on hover (out-expo, 600 ms) and is always present on focus.

### Photo
- Fixed aspect ratio, work-tone surface while loading, alt text in all four languages.
- Optional clip-path reveal when it enters the viewport, and optional parallax inside the frame.
- **Placeholder:** flat surface in the dark tone at the correct ratio with a small `[čoskoro]` label; never a fake texture that could be mistaken for a real photograph.

### Navigation
- **Desktop:** a minimal bar with the logo on the left and Portfolio · Materiály · O mne · Kontakt · `[SK]` · theme · Motion on the right, in label type. It hides when scrolling down and returns when scrolling up.
- **Mobile:** logo + "Menu" opens a full-screen menu with large links; language, theme and Motion are at its bottom. It works without JavaScript.
- **Toggles:** theme (dark/light) and Motion (on/off) are switches with visible labels; the choice is kept only in the visitor's browser.

### Motion
- Profiles: **full** (smooth scroll, parallax, reveals), **lite** (touch, small screen, weak hardware: short reveals, no smooth scroll or parallax), **reduced** (OS setting or Motion off: fades of 200 ms or less only).
- **Hero stir:** the cursor gently distorts the hero photo, like disturbing still water, and it settles back when the cursor stops (WebGL or SVG displacement filter). Only with the **full** profile and a fine pointer; on touch, lite, reduced motion or with Motion off it is the plain static photo. The distortion is subtle enough that the piece stays recognisable and never hides it.
- Easing out-expo `cubic-bezier(.16,1,.3,1)`; durations 200 / 600 / 1000 ms.
- Content is fully visible without JavaScript; hidden start states exist only after the script has chosen a profile.

## Do's and Don'ts

### Do:
- **Do** let a photograph fill the screen before adding words to it.
- **Do** write metadata as `[Orech] [2025] [120 × 60 cm]`.
- **Do** use the work's tone for its loading surface, timeline dot and hover.
- **Do** keep every motion effect optional and adapted to the device profile.
- **Do** check every text colour against AA (4.5:1) in both themes.

### Don't:
- **Don't** show prices, stock, "order", "made to measure" or any shop-like element (PRODUCT.md).
- **Don't** use Fired Brick for text under 24 px.
- **Don't** add shadows, rounded corners, gradients or film grain.
- **Don't** use a second typeface, capitalised headings or tracked-out capital labels.
- **Don't** add a preloader, custom cursor or magnetic effects.
- **Don't** use stock, hotlinked or inspiration-site images; placeholders stay flat and labelled `[čoskoro]`.
