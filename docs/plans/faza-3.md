# Phase 3: pages (branch `faza-3-stranky`)

> Approved by Filip on 2026-12-01 with two changes (below, "Filip's changes on approval"). Branch `faza-3-stranky`, branched from `faza-2-dizajn-system`.

## Context
The home page is now in the new design system (DESIGN.md: black + brick, Uncut Sans + one Ephesis word, rounded frames, glass, Dieste motion). The other pages are still the phase-0/1 shop leftovers:
- `/portfolio` is an old card grid plus the product catalogue;
- `/materialy` is a shop filter catalogue with "na objednávku" and the cart;
- `/portfolio/[id]` **doesn't exist**, so the home links lead to a 404;
- o-mne, kontakt and ochrana-udajov use inverted `bg-fg` with low-contrast text;
- there is no per-page SEO, sitemap or robots;
- `getPortfolioItems` / `getWoodProducts` throw when the DB is down (SPEC §9).

Phase 3 rebuilds them in the home style, in 4 languages, with DB fallbacks.

## Visual decisions (Filip, 2026-12-01, 3 rounds)
| page | decision |
|---|---|
| `/portfolio` | Full **timeline** like home (centre line, square marker, alternating photos, current year at the marker) **+ pinned year rail** on the side (jump to year). Filter pills above. |
| Filters | **4 simple**: Všetko · Nábytok · Doplnky · Objekty. Old DB categories mapped by a function (DB migration in phase 4). Links `?kategoria=` work without JS. |
| `/portfolio/[id]` | **Full-screen first photo + glass card** (name, `[drevo] [rok] [rozmery] [kategória]`), then a short text and photos stacked large (full / pairs). |
| Detail bottom | **Giant next title**: "Ďalšie dielo" + giant name, small photo following the cursor (full + mouse); small "← Predošlé" link above. |
| `/materialy` | **Large swatch grid** 2–3 cols: grain photo, name, `[character]`; hover zooms the grain. No shop filters. |
| `/materialy/[druh]` | **Kept, simplified**: big grain photo, name `[character]`, short text, "Diela z tohto dreva" (portfolio works of that species). |
| `/o-mne` | Home scene "Ahoj, som Matej." + longer placeholder text + "Ako pracujem" in 3 short blocks (placeholders until Matej sends text, with his consent, SPEC §14). |
| `/kontakt` | Full-screen "Napíš mi." scene (e-mail + copy + `[Slovensko]`). |
| `/ochrana-udajov` | Calm reading column (≤65ch), sections numbered `[01]`, sticky table of contents on desktop. |
| 404 | Giant split "40 / 4" (like "Napíš mi."), one line, pill back home; 4 languages; real 404 status. |
| Page headers | **Giant title, letters assemble** (like BELIWOOD / "Ahoj") + `[count]` label, e.g. `[12 diel]`. Full only; fade in lite. |
| Page transitions | **Soft fade + lift** (~16 px, 200–400 ms), never blocking. |
| Mobile | Line on the left, photos full width with the name under them, filter pills scroll sideways, year rail hidden. Detail: 4:5 frame, card under the photo. |

## Filip's changes on approval (2026-12-01)
1. **Matej's consent is not obtained yet.** Until Filip confirms it, his name goes nowhere new:
   - no `creator: Person` in JSON-LD, no `Person` schema on the home page, no name in meta titles or descriptions;
   - one constant `AUTHOR_NAME_CONFIRMED = false` in `lib/author.ts` makes it a one-line switch later;
   - while it is `false`, `/o-mne` greets neutrally ("Ahoj, / vitaj.") instead of "som Matej.".
   - Note: the home page already shows "Ahoj, som Matej." from phase 2. That is unchanged here, and Filip decides separately whether to put it behind the same switch.
2. **Placeholder texts stay neutral and factual.** They make no claims about Matej's methods, experience, years or quality. They are marked as placeholders in the dictionaries (top-level `_placeholders` list) and listed below, so Filip can send the real texts.

## Placeholder texts (waiting for real texts from Filip / Matej)
All 4 dictionaries (`dictionaries/{sk,en,de,pl}.json`) carry the same keys; the SK value is quoted.

| key | where | placeholder (SK) |
|---|---|---|
| `materials.species.<key>.character` (9 species: dub, buk, ceresna, orech, orech-americky, dub-bahenny, suar, oliva, javor) | `/materialy` swatch label, species detail | empty → shown as `[čoskoro]` |
| `materials.species.<key>.text` (same 9) | species detail | "Popis tohto dreva doplníme." |
| `about.pageText1`, `about.pageText2` | `/o-mne` | "Tu bude dlhší text o BeliWood a o autorovi diel. Pripravujeme ho." / "Dovtedy sú v portfóliu ukážky hotových prác." |
| `about.how1Title`…`how3Title` | `/o-mne` "Ako pracujem" | "Drevo", "Postup", "Detail" |
| `about.how1Text`…`how3Text` | `/o-mne` "Ako pracujem" | "Text pripravujeme." |
| `about.helloNeutral` | `/o-mne` while the name is not confirmed | "vitaj." |

The species text shown in the swatch grid comes only from these keys, never from the old shop fields in the DB.

## 1. Data layer (DB fallbacks, SPEC §9)
- **`lib/db.ts`:** keep the functions throwing. Wrap them in one shared helper:
  - move `safe()` from `lib/homeData.ts` to `lib/safe.ts`;
  - it logs a one-line `console.error` and returns the fallback.
- **New `lib/works.ts`:** extracts and generalises the `HomeWork` mapping from `homeData.ts`.
  - `toWork(item)` produces the HomeWork shape, plus `description`, `photos[]` (`img` for now; a gallery comes in phase 4), `group` (4-category key) and `speciesKey`.
  - `getWorks()` returns the list with `dbDown: boolean`.
  - `getWork(id)` returns a work and its prev/next neighbours by year.
  - `groupByYear(works)` returns `{year|null, works}[]` sorted newest first, with `[čoskoro]` (no year) last.
  - `homeData.ts` then reuses these.
- **`lib/categories.ts`:** `toGroup(oldCategory)` maps the 12 old values plus nábytok/doplnky/kuchyňa:
  - `nabytok`: stoly, konferencny-stol, postele, kniznice, doska-umyvadlo, nábytok;
  - `doplnky`: hodiny, doplnky, kuchyna;
  - `objekty`: monolity, priecne-rezy, korene, atyp;
  - `material` (hranoly, forsty) is shown on /materialy, not in the portfolio filter.
  - Unknown values go to `objekty`.
- **`lib/species.ts`:** groups `wood_products` **by species**, giving one swatch per species with a slug. The slug is an ASCII species key, e.g. `ceresna`, `dub-bahenny`.
  - Swatch photo: the first real photo, else the dev sample (`sampleForSpecies`), else `[čoskoro]`.
  - The species name and `[character]` text come from the dictionaries (`species.<key>.{name,character,text}`), not from the DB. The shop fields (thickness, moisture, price, stock) are not read at all.
- **Behaviour when the DB is down:**
  - `/portfolio` shows the header, a calm note `[Diela sa nepodarilo načítať — skús neskôr]` and no timeline;
  - the detail page and `/materialy/[druh]` call `notFound()` only when the item truly doesn't exist; when the DB is down they show the same note with status 200 (no 500);
  - `/materialy` still shows the species list from the dictionaries, with `[čoskoro]` swatches.
- **Old routes:**
  - `/materialy/:id` (numeric) redirects 308 to `/materialy/<species slug>` (a lookup in the page, `permanentRedirect`);
  - `/products/[id]` redirects to `/portfolio`, and the old `ProductDetailClient` route is deleted;
  - the sales code itself stays behind the flag (CLAUDE.md).

## 2. Shared components (new)
- **`components/ui/PageTitle.tsx`:** a giant title with letters split into `.ch` spans, an `sr-only` full text and an optional `[label]`.
  - Reuse the letter split and assembly from `HomeAbout` by extracting it to `components/fx/assemble.ts`.
  - That module provides `splitLetters()` (JSX) and `assembleIn(scope, profile)`; HomeAbout and HomeHero switch to it.
  - The CSS failsafe `[data-assemble]:not(.is-assembled)` already exists in `globals.css`.
- **`components/timeline/Timeline.tsx`:** generalises `TimelineTeaser` (line, marker, year at the marker, once-played reveal, hover caption).
  - Props: `{groups, lang, t, soonLabel, rail?: boolean}`.
  - With `rail`, a sticky year list appears on the left on desktop. It uses anchor links `#rok-2025`, so it works without JS; in full it scrolls with the smoother, and the current year is highlighted through the same ScrollTriggers.
  - `TimelineTeaser` becomes a thin wrapper.
- **`components/ui/FilterPills.tsx`:** server-rendered `<Link>` pills with `aria-current`; they scroll sideways on mobile.
- **`components/ui/GlassCard.tsx`:** extracted from `HomeHero` (name, bracket rows, optional pill link), reused by the detail page.
- **`components/fx/CursorPreview.tsx`:** a small photo following the cursor, for full profile with a mouse only.
  - It moves with `transform` through `gsap.quickTo`, sits behind the text and uses `pointer-events: none`.
  - It is used for the "Ďalšie dielo" link only. This is not a custom cursor; DESIGN.md bans those.
- **`components/home/HomeAbout` / `HomeContact`:** each gets a `variant="page"` prop. The page variant uses an `h1` instead of `h2` and adds the extra blocks on `/o-mne`.
- **Remove** after the move:
  - `components/PageHeader.tsx`;
  - `KolekciaClient.tsx`, `DrevoClient.tsx`, `WoodDetailClient.tsx`, `products/ProductsClient.tsx` (and `ProductCard` / `ProductGrid` if nothing else imports them);
  - check with grep first.
  - The cart store and sales API stay behind the flag.
  - The cart import in `Navbar.tsx` stays (behind the flag).

## 3. Pages
Each is a server component that reads the dictionary and data. Client islands handle only the motion.
- **`portfolio/page.tsx`:**
  - `PageTitle` ("Portfólio" `[N diel]`), `FilterPills`, `Timeline rail`;
  - the `searchParams` filter (async in Next 16) is validated against the 4 keys;
  - an empty filter result shows the note `[V tejto kategórii zatiaľ nič]`.
- **`portfolio/[id]/page.tsx`:**
  - async `params`, id validated as a positive integer, `generateStaticParams` not used (dynamic, DB);
  - hero frame like `HomeHero` without letters: `Photo priority` full-screen (`rounded.xl` frame), `GlassCard`;
  - then text (`lead` + `body`) and photos: the first full width, then pairs;
  - then "← Predošlé", then a giant "Ďalšie dielo" + `CursorPreview`;
  - motion: full → photo scale 1.06 on scroll and once-played photo reveals, through `wireReveals` `data-reveal="clip"`; lite → fades.
- **`materialy/page.tsx`:** `PageTitle` `[N druhov]`, grid `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`, square `Photo` and name + `[character]`; hover scales the image to 1.06 inside the frame (CSS, full + mouse).
- **`materialy/[druh]/page.tsx`:** 3:2 photo, name `[character]`, text, "Diela z tohto dreva" (up to 4 works, `Photo` + name; hidden when there are none).
- **`o-mne/page.tsx`:** `HomeAbout variant="page"` + long text (`homepage_settings.about` → dictionary fallback) + "Ako pracujem" (3 blocks `[01]` `[02]` `[03]`, placeholder texts marked as placeholders in the dictionary).
- **`kontakt/page.tsx`:** `HomeContact variant="page"` (h1).
- **`ochrana-udajov/page.tsx`:**
  - remove the nested `<main>` and the duplicate ©;
  - `PageTitle`, then a 12-col layout with the table of contents (anchor links, sticky) on the left and the 65ch body text with `[01]` numbers.
- **404:**
  - `app/[lang]/not-found.tsx` renders the new `NotFoundContent` (giant "40 / 4", text, pill), in 4 languages (`notFound.*`);
  - `app/global-not-found.tsx` gets the same look, Slovak with an English line under it (it has no language segment);
  - check that the status is 404.
- **`app/[lang]/template.tsx`:** soft fade + 16 px lift (`opacity` / `transform`, 300 ms out-expo). Off in reduced; without JS nothing is hidden.

## 4. SEO (SPEC §9, part of "pages")
- `generateMetadata` on every page: a unique title and description per language from the dictionaries (`meta.<page>.{title,description}`), `alternates.languages` (hreflang for all 4 + x-default) and `openGraph` (title, description, the work's photo on the detail page).
- `app/sitemap.ts`: every page × 4 languages, plus work and species details (with `safe()` → without the DB only the static pages).
- `app/robots.ts`: allow everything except `/admin` and `/api`, and point to the sitemap.
- JSON-LD:
  - `VisualArtwork` on the detail page (name, material, dateCreated) — **no `offers` or `price`** (SPEC §14) and **no `creator`** until the author's name is confirmed;
  - `WebSite` on the home page (no `Person`).

## 5. Dictionaries (all 4: SK, EN, DE, PL)
- New keys:
  - `meta.*`;
  - `portfolio.{title, count (plural forms), filters.{all,nabytok,doplnky,objekty}, empty, dbDown, rail}`;
  - `work.{wood, year, dimensions, category, prev, next, back}`;
  - `materials.{title, count, worksFrom, none}`;
  - `species.<key>.{name, character, text}` (placeholder texts until Filip / Matej supply them, labelled `[čoskoro]` where empty);
  - `about.{how1..3 title/text}`;
  - `privacy.toc`;
  - `notFound.*`.
- Plurals through `Intl.PluralRules(lang)` with `{one, few, many, other}` (SK and PL need few / many).
- Remove the unused keys (`kolekcia.*`, shop `wood.*`, `footer.tagline/navTitle/rights`, `products.*` if unused) after grepping.
- `scripts/check-dict.ts` (planned in phase 2) checks that the key sets are the same; run it.
- **Forbidden words check:** grep the dictionaries and output for cena / košík / objednávka / skladom / na mieru / price / order / Preis / zamówienie → 0 (the sales-flag code excepted).

## 6. DESIGN.md
Add only what was approved in the 3 rounds above: page title, filter pills, year rail, detail hero, next-work link with cursor photo, swatch grid, reading layout with table of contents, 404, page transition. I'll show the DESIGN.md diff before committing it, as in phase 2.

## Commit order
1. `docs/plans/faza-3.md`
2. data layer (`safe`, `works`, `categories`, `species`) + homeData refactor
3. shared components (assemble, PageTitle, Timeline+rail, FilterPills, GlassCard, CursorPreview)
4. `/portfolio` + detail
5. `/materialy` + species detail + redirects
6. `/o-mne`, `/kontakt`
7. `/ochrana-udajov` + 404 + page transition
8. SEO (metadata, sitemap, robots, JSON-LD)
9. dictionaries cleanup + check-dict
10. remove old shop clients
11. DESIGN.md (after your approval of the diff)
12. wiki update

After each group: `git diff --stat`, and I'll tell you when to restart `npm run dev`. Nothing is pushed or merged, and there are no DB writes.

## Risks
- **Two pins on one page** (year rail + marker) → the rail is CSS `position: sticky`, not a GSAP pin; only the existing scrubs use ScrollTrigger.
- **ScrollSmoother + sticky:** sticky doesn't work inside a transformed smoother wrapper. In full the rail is therefore driven by ScrollTrigger `pin` with `pinSpacing:false`, and without the smoother it stays CSS sticky. Check in Chrome.
- **Overflow** from giant titles and the cursor preview → `overflow-x: clip` is already in place; re-run the scrollWidth check on every page.
- **Category mapping guesses** wrong for some items → mapping in one file, reviewed by you; the DB fix comes in phase 4.
- **Species slugs with diacritics** (čerešňa, dub bahenný) → ASCII slug table in `lib/species.ts`, old ids redirect.
- **Build needs the DB** → you run `npm run build`.

## Verification
- `npx tsc --noEmit`, `npm run lint` with 0 errors; `npm run build` (you run it).
- **Chrome** (your server), every page × SK/EN/DE/PL:
  - profile `full`, `lite` (`?motion=` / Motion toggle) and `reduced`;
  - 390 px and 1440 px;
  - console clean;
  - `scrollWidth === clientWidth` at every scroll step;
  - JS disabled → all content visible, filters and rail anchors work.
- **DB down:** a temporary wrong `DATABASE_URL` in your shell for `next dev` → every page renders, no 500.
- **Status codes:** `curl -I` for `/sk/neexistuje` → 404, `/sk/portfolio/999999` → 404, `/sk/drevo/3` → 308 → `/sk/materialy/<slug>`, `/sitemap.xml` → 200, `/robots.txt` → 200.
- **Impeccable detector** on every new page → no findings outside the old font-size ones.
- **Forbidden-word grep** → 0.
- **`scripts/check-dict.ts`** → all 4 dictionaries have the same keys.

## Filip does manually
- Review the category mapping table in `lib/categories.ts`.
- Real texts later: species characters and descriptions, "O mne" and "Ako pracujem" (from Matej, with his consent).
- `npm run build` + a browser check; then the wiki review.
