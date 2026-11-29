# BELIWOOD rebuild: phased plan (phases 0–7)

> After approval this file is copied to `docs/plans/2026-11-29-rekonstrukcia.md`. Each phase also gets its own `docs/plans/faza-N.md` and its own branch (`faza-0-rychle-opravy`, …). Code comments are in Slovak and explain *why* (CLAUDE.md).

## Context
beliwood.sk is a working e-shop (prices, cart, checkout, order e-mails). The sole-trader licence does not allow selling, so the site must become a portfolio. It will show the work and give contact details, with no prices, cart, stock or orders anywhere in the UI, copy or SEO. The admin gets visitor statistics. The redesign uses Impeccable with a **new palette: black + brick** (changed 2026-11-29; the old ink/linen/lime/rose is replaced and `lime` removed; exact tokens come from `DESIGN.md`, inspiration in `docs/ref/odkazy.md`). Work happens in the existing repo, one phase at a time, without losing data.

### Decisions (2026-11-29)
| topic | decision |
|---|---|
| Pinterest refs | `docs/ref/odkazy.md` exists (eladiodieste.com + vandanar.design notes); screenshots still to be added. **Phase 2 does not start until they exist.** |
| Palette | **Black + brick** (SPEC §5): near-black base, brick accent, warm light neutral; `lime` removed. Phase 2 replaces every hard-coded `#0D1321/#FFEDDF/#C5D86D/#86615C` with tokens. Phase 0 adds no colours (placeholder SVG uses neutral greys only). |
| Operator data (GDPR) | Not available yet. Phase 0 removes the placeholder and the order sections. The operator block is added later. |
| Phone +421 901 700 854 | Stays public (footer + /kontakt, `tel:` link). |
| Hosting | **Free hosting only**, and its terms must allow commercial use by a sole trader (candidate: Cloudflare Workers via OpenNext + R2 + Neon free). Phases 0–6 stay on the current Vercel. Phase 7 checks the terms and Next 16 support. |
| Route slugs | Default: the same slugs in all 4 languages (`/portfolio`, `/materialy`, `/o-mne`, `/kontakt`, `/ochrana-udajov`). Only the text is translated, not the URL. This is simpler and avoids a 4× rewrite map. |

---

## 1. SPEC §9 checked against the code

| SPEC §9 item | verified? | evidence |
|---|---|---|
| hotlink cswoods.com (hero) | ✅ | `components/Hero.tsx:94` |
| Unsplash "Náš ateliér" | ✅ | `components/HomeClient.tsx:312` (fallback when `settings.about.img` is empty) |
| domains in `remotePatterns` | ✅ | `next.config.ts:39-40` |
| invented numbers 10+/5/100 %/200+ | ✅ | `lib/db.ts:51,196` defaults, `HomeClient.tsx:83`, `homepage_settings.stats` in DB, `dictionaries/*.json statsLabels` |
| "z generácie na generáciu", "certifikované", "komorovo sušené", "priamo z pily" | ✅ | `dictionaries/sk.json:12,31,38,49,51` (+ en/de/pl) |
| GDPR placeholder + order text | ✅ | `dictionaries/*.json privacy.*` |
| SEO: same `<title>`/description everywhere | ✅ | only `app/layout.tsx:4-6` has metadata; the description says **"Predaj masívneho dreva"** (sales wording in SEO) |
| sitemap/robots/404 | ⚠️ **partly wrong** | `/sk/neexistuje` → 404 is correct. But **any path with a dot** (`/sitemap.xml`, `/robots.txt`, `/foo.php`) → homepage **200**. Cause: `proxy.ts` matcher skips paths with `.`, `app/[lang]` accepts any segment, and `layout.tsx`/pages fall back to `sk` instead of returning `notFound()`. |
| prices from the client | ✅ | `app/api/order/route.ts:21-44` |
| `saveOrders` race | ✅ | `lib/db.ts` `saveOrders` + `app/api/admin/orders/[id]/route.ts` |
| `total` integer vs. 9.99 | ✅ | `schema.ts` `total: integer`, `route.ts:78` rounds to 2 decimal places |
| unvalidated order status | ✅ | `orders/[id]/route.ts:10` |
| `PUT /api/admin/homepage` without validation | ✅ | `app/api/admin/homepage/route.ts:16-18` (also no try/catch around `req.json()`) |
| `getWoodProducts`/`getPortfolioItems` without fallback | ✅ | `lib/db.ts` (only `getProducts` and `getHomepageSettings` have one) |
| constant HMAC token, 30 days | ✅ | `lib/adminAuth.ts:11-15`, `login/route.ts:66` |
| in-memory rate limit | ✅ | `lib/rateLimit.ts` |
| CSP/headers | ✅ exist | `next.config.ts` — but see the CSP + fonts bug below |
| npm audit / unused packages | ✅ | 7 vulns (1 critical = **`next` itself**). `zustand` is used only in `store/cartStore.ts`, `resend` only in `api/order`, `heic2any` in `lib/compressImage.ts` (stays) |

### What SPEC missed
1. **🔴 Admin password in a public repo.** `FIFO260/beliwood` is **PUBLIC**, and the tracked file `.claude/settings.local.json` contains a curl command with `"password":"beliwood2024"`. If that is (or ever was) the production `ADMIN_PASSWORD`, the admin is compromised. → Phase 0: rotate the password, untrack the file. It stays in git history, so rotating is the real fix.
2. **🔴 `next@16.2.7` has a critical advisory** (proxy bypass + Server Actions DoS). → Phase 0: upgrade to the patched 16.2.x.
3. **CSP blocks Google Fonts.** `globals.css:1` uses `@import fonts.googleapis.com`, but the CSP `style-src`/`font-src` only allow `'self'`. In production Playfair/Inter/JetBrains Mono **never load** (fallback serif/sans is shown). → Phase 2: `next/font` (self-hosted; also better for GDPR, no IP is sent to Google).
4. **`<html lang="sk>` is hard-coded** (`app/layout.tsx:17`). EN/DE/PL pages have the wrong `lang` in SSR, which hurts SEO and screen readers. `LangSetter` only fixes it on the client.
5. **Unsplash in static fallback data**: `lib/products.ts`, `lib/wood.ts`, `lib/portfolio.ts` (15 URLs). These are shown when the DB is down and were **seeded into the DB** (`lib/db/seed.ts`). Production rows may still hold Unsplash URLs, and removing `remotePatterns` would break those images. → Phase 0: SELECT check first.
6. **The DB `homepage_settings.about` overrides the dictionary.** Invented text may also be in the DB, not only in the JSON files.
7. **Accept-Language is detected wrongly** (`proxy.ts:6-9`): it uses substring + the order of our locales, so `de,en;q=0.5` → `en`.
8. **No `drizzle/` migration folder.** The DB was created with `drizzle-kit push`. The first `generate` must make a **baseline** (it must not try to CREATE existing tables).
9. Upload error message says "max 8 MB" but the limit is 4 MB (`upload/route.ts:66`). `req.json()` without try/catch in admin PUT/PATCH (500 instead of 400). `parseInt("12abc")===12` is a loose id check. `img` fields accept any string (should be only `/uploads/…` or a Blob URL).
10. Admin has no `robots: noindex`. Admin is a single 1,804-line client component (`app/admin/page.tsx`), so phase 4 splits it.
11. No tests. Acceptance relies on tsc/lint/build + curl checks + the browser.
12. Cart uses `localStorage` (zustand persist). After it is turned off, old visitors still have the `cart` key. Harmless, but the cart code must not run.
13. Live: the products section shows pens under "Nábytok na mieru" plus "Fotka upravená pomocou AI". This is **DB data**; Filip fixes or deletes it in the admin.

## 2. Impeccable: status
- **Not installed.** There is no `.claude/skills/impeccable`, no package, no `PRODUCT.md`/`DESIGN.md`. npm has `impeccable@4.12.0` (pbakaus/impeccable, bin `impeccable`).
- I could not install it in plan mode. **Your approval is needed for:** (a) running `npx impeccable install` (downloads and runs third-party code, writes skill files into `.claude/`); (b) `/impeccable hooks on`, which changes `.claude/settings*.json`. Untrack `settings.local.json` first (phase 0), or hooks will end up in the public repo. (c) `/impeccable init` and `document` are interactive, and you answer the product questions.
- Placement: phase 1, step 1 (as in SPEC).

---

## Phase 0: quick fixes (branch `faza-0-rychle-opravy`) — ✅ done 2026-11-29 (7 commits, not merged/deployed; Next ended at 16.4.6; `remotePatterns` cleanup waits for the SQL result)
**Goal:** legally safe within one deploy. No redesign.

Steps
1. **Security:** `git rm --cached .claude/settings.local.json` + add `.claude/settings.local.json` to `.gitignore`. Upgrade `next` + `eslint-config-next` to the patched **16.4.6** (npm audit: vulnerable range up to 16.4.4), then `npm audit fix` (no `--force`).
2. **Sales flag:** new `lib/features.ts` with `export const SALES_ENABLED = false` and a Slovak comment on why (licence; code kept for the future). Use it in:
   - `app/[lang]/layout.tsx`: do not render `CartPanel`.
   - `components/Navbar.tsx`: hide the cart button and the "Nábytok" link (or keep it without prices; see 4).
   - `components/ProductCard.tsx`, `WoodCard.tsx`, `HorizontalScroll.tsx`, `HomeClient.tsx:211`, `app/[lang]/products/[id]/ProductDetailClient.tsx`, `app/[lang]/drevo/[id]/WoodDetailClient.tsx`, `app/[lang]/drevo/DrevoClient.tsx`: hide price, "do košíka", "skladom", the price filter, and the sort by price.
   - `app/[lang]/checkout/page.tsx`, `success/page.tsx` → `notFound()`.
   - `app/api/order/route.ts` → `410 Gone` **before** reading the body (no e-mail, no DB).
   - `components/Footer.tsx:110`: remove the checkout link.
3. **Images:** `Hero.tsx` and `HomeClient.tsx:312` → local neutral placeholder `public/placeholder/drevo.svg` (wood-grain SVG pattern with no text, labelled `placeholder` in the file name and alt). Replace the Unsplash URLs in `lib/products.ts`, `wood.ts`, `portfolio.ts` with the placeholder. Remove `images.unsplash.com` and `cswoods.com` from `remotePatterns` **only after** the DB check (manual step) comes back clean.
4. **Invented content:** remove the stats block from `HomeClient.tsx` (the `stats` column stays in the DB). In the 4 dictionaries, replace `hero.tagline`, `hero.sub`, `marquee`, `home.woodSub`, `home.aboutTitle/P1/P2` with neutral, true text with no claims (for example "Ručná práca z masívneho dreva."). Remove the `statsLabels` usage.
5. **GDPR:** rewrite `privacy.*` in all 4 languages. Remove the orders/cart/delivery sections and the operator placeholder (contact only via info@beliwood.sk until the data arrives).
6. **SEO minimum + 404:** change the description in `app/layout.tsx` (no "Predaj"). In `app/[lang]/layout.tsx` and every page, an invalid `lang` → `notFound()` (+ `export const dynamicParams = false`), which fixes the dotted paths returning 200. Missing product/wood id → `notFound()`.

- **Data/DB:** no schema change. Read-only SELECT check of the `img` columns + `homepage_settings` (after a backup; see manual steps).
- **Risks:** removing `remotePatterns` while the DB holds Unsplash URLs → broken images (handled by the order of steps). The next upgrade can break the build → run the build before the commit. Dictionary type: `Dictionary` comes from `sk.json`, so all 4 JSON files must keep the same keys.
- **Acceptance:** `tsc`/`lint`/`build` clean. `curl` on `/sk`, `/en`, `/de`, `/pl`, `/sk/products`, `/sk/drevo`: the HTML must not contain `€`, `košík`, `cart`, `Skladom`, `In stock`, `Predáv`, `cswoods`, `unsplash` (grep script). `/sitemap.xml`, `/foo.php`, `/sk/checkout` → 404. `POST /api/order` → 410. Browser check (mobile + desktop): no cart, the home page works.
- **Manual (Filip):** 🔴 **change `ADMIN_PASSWORD` in Vercel env** (if `beliwood2024` is or was the production password) + redeploy. Make a `pg_dump` backup (I'll give you the command; the URL from `.env.local` stays with you). In the admin, fix or delete the products with pens and the "AI" description, and clear the `about` texts if they contain invented text.

## Phase 1: foundation (branch `faza-1-zaklad`)
1. Impeccable: `npx impeccable install` → `/impeccable init` (`PRODUCT.md`: register brand/portfolio, users per SPEC §10) → `/impeccable hooks on`. **`DESIGN.md` waits for `docs/ref/`.**
2. New IA + 301 redirects (in `next.config.ts` `redirects()`, permanent): `/:lang/products` → `/:lang/portfolio`, `/:lang/products/:id` → `/:lang/portfolio`, `/:lang/kolekcia` → `/:lang/portfolio`, `/:lang/drevo(/:id)` → `/:lang/materialy(/:id)`, `/:lang/gdpr` → `/:lang/ochrana-udajov`, `/:lang/checkout|success` → `/:lang`. New routes come with temporary content (old components without prices); the new nav lists Portfólio, Materiály, O mne, Kontakt.
3. Placeholder component `components/Placeholder.tsx` (correct aspect ratio, `data-placeholder`; its look is a visual decision → asked in phase 2 rounds, until then the neutral phase 0 SVG) + a helper `lib/images.ts` `isPlaceholder()`.
4. Fix `proxy.ts` Accept-Language parsing (q-values) + `<html lang>` from the route (root layout under `[lang]`, or `generateMetadata`; first read `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`).
- **DB:** none. **Risk:** redirect loops between `proxy.ts` and `redirects()` → test with `curl -I` for each old URL. **Acceptance:** every old URL → 301 → 200. Impeccable `PRODUCT.md` exists. **Manual:** approve the Impeccable install/hooks, answer `init`.

## Phase 2: design system (branch `faza-2-dizajn-system`), ⛔ needs `docs/ref/`
> **Design is planned together with Filip** (CLAUDE.md, SPEC §11). Phase 2 starts with rounds of multiple-choice questions: palette and shades, typography, layout of every page, hero, portfolio, animations and interactions, navigation, mobile. No visual decision and nothing written to `DESIGN.md` without his approval. This also applies to every later visual choice (incl. the look of the phase 0 placeholder, which is provisional).
1. Read `docs/ref/` (odkazy.md + screenshots) → `/impeccable document` → `DESIGN.md` (rhythm, grid, type, photo/text ratios, colour roles: near-black base, brick accent, warm light neutral; WCAG AA contrast check via `colorize`). Consider the Vandana idea of a visible "animations on/off" toggle; it fits `lib/motion.ts`.
2. Tokens in `globals.css` `@theme` (colours already exist; add spacing, type scale, widths), `next/font` instead of `@import` (fixes the CSP font bug), `/impeccable typeset`.
3. Base components: `Container`, `Section`, `Heading`, `Photo` (next/image + placeholder + 4-language alt), `Button/Link`.
4. **`lib/motion.ts`** + `useMotionProfile()` hook. It returns `full | reduced | lite` from `prefers-reduced-motion`, `(pointer: coarse)`, `hardwareConcurrency ≤ 4`, `deviceMemory ≤ 4`, `saveData`, a short FPS probe (~500 ms rAF), and viewport width. Refactor `fx/Cursor`, `Magnetic`, `SmoothScroll`, `HeroScene`, `Preloader` (once per session, hard timeout of 1 s), `reveal.ts`, and `template.tsx` to use it. Content stays visible without JS (no initial `opacity:0` in CSS).
5. Candidate new effects (only proposals for the question rounds, nothing decided): clip-path photo reveal on scroll, slight image parallax inside the frame, horizontal scroll of the portfolio (reuses `HorizontalScroll.tsx`; desktop + `full` only), cross-fade between photos in the detail view.
- **Risk:** CLS from font changes → `next/font` with `adjustFontFallback`. **Acceptance:** Impeccable detector clean on the component page. Reduced-motion and touch emulation in DevTools turn the effects off. **Manual:** add the screenshots.

## Phase 3: pages (branch `faza-3-stranky`)
Home, `/portfolio` (filter by category and species, client-side, works without JS as a full list), `/portfolio/[id]` (gallery, material, dimensions, year, description), `/materialy` (+ detail; species, character, no prices), `/o-mne` (placeholder text until Filip sends the real one), `/kontakt` (e-mail + phone + region), `/ochrana-udajov`. All text lives in `dictionaries/*.json` (4 languages). Per page: `/impeccable critique` → `layout` → `polish` → detector.
- **DB:** reads only (the multi-photo gallery comes from phase 4; until then use one `img`). **Risk:** the dictionary grows, so keep it in sync with a key-parity check script (`scripts/check-dict.ts`). **Acceptance:** 4 languages × 7 pages, mobile/monitor, empty states (0 works). **Manual:** "O mne" text, list of wood species.

## Phase 4: admin (branch `faza-4-admin`)
1. **Auth:** tables `admin_sessions` (`id` = sha256 of a random 32-byte token, `created_at`, `expires_at`, `last_seen`) and `login_attempts` (`key` = hashed IP, `count`, `window_start`). The cookie `admin_session` is `httpOnly`, `sameSite=strict`, `secure`, 7 days. Logout deletes the row. `lib/adminAuth.ts` rewritten; `lib/rateLimit.ts` → DB. `Origin` check on every mutating admin method (shared helper `requireAdmin(req)`).
2. **Portfolio:** table `portfolio_images` (`id`, `item_id` FK cascade, `url`, `alt_sk/en/de/pl`, `sort_order`), plus `portfolio_items.sort_order`. Migration copies the current `img` into `portfolio_images`. Upload: the DB record is written first, then old images are cleaned up. For orphans, add an admin "Vyčistiť nepoužité súbory" (list Blob vs. DB).
3. Materials CRUD without price/stock fields (the columns stay, defaults only). Homepage settings with a validator (`validateHomepageInput`). The Orders tab is removed; `GET /api/admin/orders` stays as read-only CSV export, PATCH/DELETE → 410.
4. Split `app/admin/page.tsx` into `app/admin/(tabs)/…` components.
- **DB:** first `drizzle-kit generate` → **baseline** migration (mark as applied, do not run). Then a migration for the new tables. **Always `pg_dump` first.** **Risks:** logging yourself out (keep the old login until the new one is verified on a preview deploy); the image data migration. **Acceptance:** login/logout/expiry, 11th wrong attempt → 429 even across instances, POST without the correct `Origin` → 403, CRUD + photo order. **Manual:** backup, `ADMIN_PASSWORD` (strong), apply the migration to production in the agreed window.

## Phase 5: statistics (branch `faza-5-statistiky`)
1. Table `page_views` per SPEC §8 + indexes `(created_at)`, `(path, created_at)`.
2. Collection: a small client component `components/Track.tsx` in `[lang]/layout`. On `pathname` change it calls `navigator.sendBeacon('/api/track', {path, lang, workId})`. Why the client and not `proxy.ts`: no prefetch hits, almost no bots without JS, and the proxy does not wait for the DB. `app/api/track/route.ts` checks Origin, the bot UA regex, path whitelist (not `/admin`), and rate limits by hash. `visitor_hash = HMAC-SHA256(TRACKING_SECRET, YYYY-MM-DD + ip + ua)`: the daily salt is derived from the date, so nothing needs storing and IP/UA are never stored.
3. Retention: delete rows older than 13 months during writes (~1 % chance per request). Why: no cron dependency, which matters for the hosting move.
4. Admin tab: totals for today/7 days/30 days, a daily chart (inline SVG, no library), top 10 pages and top 10 works (`date_trunc`, `count(distinct visitor_hash)`).
5. Add the visit counter to `/ochrana-udajov` (4 languages).
- **DB:** migration + backup. **Risks:** Neon free-tier limits (one write per view is fine at this traffic); the CSP `connect-src 'self'` is already OK. **Acceptance:** a view in an incognito window shows up; `/admin` and a bot UA do not; the DB has no IP/UA. **Manual:** set `TRACKING_SECRET` in Vercel env (random 32 bytes).

## Phase 6: quality (branch `faza-6-kvalita`)
`generateMetadata` per page × language, `alternates.languages` (hreflang), `app/sitemap.ts`, `app/robots.ts` (disallow `/admin`, `/api`), OG images, `not-found.tsx` in design, admin `noindex`, WCAG 2.2 AA (`/impeccable audit` + keyboard + contrast of brick text on near-black!), Lighthouse (LCP < 2.5 s, CLS < 0.1), CSP tuned (remove `https:` from `img-src` → only `'self'` + the Blob/R2 domain), sales-word grep script over the build output (`.next/server/**/*.html`). Remove unused `zustand` only if the cart code is kept another way. Keep `resend` per SPEC (code is kept behind the flag).
- **Acceptance:** SPEC §12 in full. **Manual:** Google Search Console + submit the sitemap.

## Phase 7: deployment (branch `faza-7-nasadenie`)
1. **Research (no code yet):** current terms of the Cloudflare Workers/Pages free plan for commercial use; OpenNext Cloudflare adapter support for **Next 16** (`proxy.ts`, next/image); R2 free tier; Neon free plan (commercial use, limits). Possible alternative: Netlify free. Output is `docs/plans/faza-7-hosting.md` with sources and dates, plus a recommendation **for your approval**.
2. If Cloudflare: `@opennextjs/cloudflare`, Blob → R2 (`lib/uploads.ts`, `api/admin/upload`, migrate existing files + rewrite URLs in the DB), **`postgres.js` on Workers → Hyperdrive or `@neondatabase/serverless`** (risk: `lib/db/index.ts` uses TCP), next/image loader (Cloudflare Images is paid → `unoptimized` + pre-sized uploads), env in Wrangler secrets.
3. Production DB migration: `pg_dump` → migrations → smoke test → DNS switch (with a lowered TTL beforehand) → keep Vercel running 1 week as fallback.
- **Risks:** largest of all phases (runtime differences). **Manual:** Cloudflare account, DNS for beliwood.sk, secrets, final approval of the switch.

---

## Rules that apply to every phase
- Read `node_modules/next/dist/docs/` first (proxy, metadata, i18n, fonts, images).
- Mutations: auth → validation → `lib/db.ts` → cleanup. Do not trust the client.
- Comments in Slovak with the "why". Text only in `dictionaries/*.json`.
- After a phase: update the wiki `beliwood-*` page + add an entry to `beliwood-log.md`; update the fix status in `beliwood-review-2026-11-29`.

## Verification (every phase)
`npx tsc --noEmit` · `npm run lint` · `npm run build` · curl script (status codes, sales words in HTML) · Impeccable detector (from phase 1) · manual check in the browser (Chrome via claude-in-chrome): SK/EN/DE/PL, mobile 390 px + 2560 px, reduced-motion, no JS.

**Stop after the plan. Phase 0 starts only after your approval.**
