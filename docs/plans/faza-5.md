# Phase 5: Visitor statistics (branch `faza-5-statistiky`, from `main`)

> **Status (2026-12-08): DONE on `faza-5-statistiky` — not pushed, migration applied to the Neon dev branch only.** `tsc`, `lint`, `build`, `check:dict` clean; `test:unit` 15; Robot `08_statistics` 5/5 (against `STATS_DEV=1 npm run dev`; the counting test is SKIPPED, not failed, on a plain `next dev`).
>
> Deviations from the plan: the Robot suite is `08_statistics.robot` (06/07 were taken); the beacon has **no** `navigator.webdriver` check (Playwright sets it, so Robot could never see the beacon — the server drops headless UAs anyway); the beacon dedupes the same language+path sent twice in a row (React Strict Mode runs effects twice in dev). The shared Robot keyword "The requests a visitor's browser makes on" moved from `10_production_build` to `public.resource`. Two read-only fixture commands (`stat-views`, `unpublished-work`) were added to `scripts/robot-fixture.ts`. Found by looking at the page: `${from}::date` cast only the number after `-` (fixed with parentheses).

## Context
SPEC §2.4 / §7 / §11.5: Filip wants to see site traffic in `/admin`. SPEC §8 proposed raw `page_views` rows with a daily visitor hash. **Filip's legal decision (2026-12-08) replaces that:** no per-visitor hash or identifier of any kind (no IP/UA hash, no fingerprint). The site stores only aggregate counters (day × path × language × device type → views), kept 13 months. There is no "unique visitors" metric. No cookies or localStorage for stats, and no consent banner. It must be cheap on Vercel Hobby + Neon free. Nothing is pushed.

## Decisions (Filip, 2026-12-08)
| Topic | Decision |
|---|---|
| Data | Aggregates only: `(day, path, lang, device) → views`, `+1` upsert. No raw rows, no hash, IP/UA never stored |
| Retention | 13 months, then delete |
| Collection | Client beacon `navigator.sendBeacon('/api/track')` after load + on client-side navigation. No-JS visits aren't counted (pages still work) |
| Pages | All public pages: `/`, `/portfolio`, `/portfolio/[id]` (published works only), `/materialy`, `/materialy/[druh]`, `/o-mne`, `/kontakt`, `/ochrana-udajov`. Not counted: 404, `/admin`, `/dev`, disabled checkout/products/success |
| Own visits | (1) logged-in admin session → skipped server-side; (2) "Nepočítať toto zariadenie" switch in Účet (localStorage `bw-no-stats` on the admin's own device only, never sent); (3) writes only when `VERCEL_ENV=production`, or in `next dev` with `STATS_DEV=1` (dev DB) |
| Abuse | Path allowlist + published-work check (no junk rows), same-origin `Origin`/`Sec-Fetch-Site`, bot UA filter, existing in-memory `lib/rateLimit.ts` keyed by IP (memory only, few minutes, never written) |
| Admin | 5th nav item **Štatistiky** `/admin/statistiky`. Totals (today / 7 d / 30 d / 12 mo), time bar chart, top 10 pages, top 10 works, language and device breakdown. Periods `?obdobie=7d|30d|12m` (works without JS), day boundary Europe/Bratislava |

## Step 0: Branch, plan, SPEC
- `git switch -c faza-5-statistiky`; save this plan as `docs/plans/faza-5.md` (English, faza-4c format).
- SPEC §8 rewritten to the aggregate model above. §7: device type approved (coarse type only), no visitors metric. §14: "anonymné štatistiky návštev: bez cookies, bez IP a bez akéhokoľvek identifikátora, len súhrnné počty".

## Step 1: Schema + migration (dev DB only)
- `lib/db/schema.ts`: `deviceEnum ('mobile','tablet','desktop')` and `pageStatsDailyTable` `page_stats_daily`: `day date`, `path text`, `lang text`, `device`, `work_id integer null` (FK `works.id` on delete set null, for top-works join), `views integer not null default 1`. Composite PK `(day, path, lang, device)`. Index on `day`.
- `npm run db:generate` → `drizzle/0004_*.sql`. Check `npm run db:which` = dev fingerprint `311bd0b757` **before** `npm run db:migrate`. Never touch connection strings (memory: dev-db-isolation).

## Step 2: Pure helpers + unit tests (`lib/stats/`)
- `classify.ts`: `isBot(ua)` (bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|…, empty UA = bot), `deviceType(ua)`, `normalizePath(path)` → `{ path, kind, workId? , druh? } | null` against the allowlist (reuse `parseId` from `lib/works`, categories from `lib/categories.ts`).
- `classify.test.ts`, run by the existing `npm run test:unit`.

## Step 3: `POST /api/track` (`app/api/track/route.ts`)
Order: bail-outs → validation → db, always answering `204` (no information leak):
1. Not production (and no `STATS_DEV=1`) → 204.
2. `Sec-Fetch-Site`/`Origin` not same-origin → 204. Bot UA → 204. `checkRateLimit('track:'+ip, ~60 / 10 min)` exceeded → 204.
3. Admin session cookie present and valid (`readSession` from `lib/auth/session.ts`) → 204.
4. Body ≤ 1 KB JSON `{ path, lang }`, `lang ∈ locales`, `normalizePath` ok. Work detail → work must exist and be published.
5. One upsert: `insert … values ((now() at time zone 'Europe/Bratislava')::date, …) on conflict (day,path,lang,device) do update set views = page_stats_daily.views + 1`.
- `proxy.ts` matcher already excludes `api`, so nothing changes there.

## Step 4: Beacon (`components/StatsBeacon.tsx`, client, in `app/[lang]/layout.tsx`)
- `usePathname()` effect → `sendBeacon('/api/track', JSON {path without /lang, lang})`. Skip when `localStorage bw-no-stats === '1'` (try/catch), `navigator.webdriver`, or `document.prerendering`. Skip a duplicate send for the same path in the same effect run (React strict mode). Renders nothing.

## Step 5: Admin page
- `lib/stats/queries.ts`: totals, series (day buckets for 7/30 d, month for 12 m, with gaps filled to 0), top pages, top works (join `works` for SK title + link to `/admin/diela/[id]`), lang/device shares. Plus `pruneStats()` deleting `day < current_date - interval '13 months'`, called on admin stats page load (no cron needed, cheap).
- `app/admin/(app)/statistiky/page.tsx` (server, guarded by the `(app)` layout), `components/admin/StatsChart.tsx` (server-rendered SVG bars with `<title>` + visually hidden table for a11y, no chart lib), breakdown bars, empty state "Zatiaľ žiadne návštevy".
- `AdminShell.tsx` 5th item + `IconStats` in `icons.tsx`. Texts in `dictionaries/admin.sk.json`.
- `AccountPanel.tsx`: "Nepočítať toto zariadenie" toggle (localStorage, works on non-logged-in devices once set while logged in).
- Visual: existing admin tokens/`ui.tsx` only. Show the page in the browser to Filip before finishing. `DESIGN.md` isn't changed without approval. Run the Impeccable detector and fix any findings.

## Step 6: Privacy page (4 languages, `dictionaries/{sk,en,de,pl}.json` `privacy.*`)
- `s2list`: new item for anonymous visit statistics (page, language, coarse device type, day; no IP, no cookies, no identifier, can't link visits to a person).
- `s3p`: purpose = knowing which pages/works are viewed. Basis: legitimate interest (Art. 6(1)(f)). Note that the counts aren't personal data once aggregated.
- One sentence (s3p): to stop abuse of the statistics endpoint, the IP address is held only in server memory for a few minutes and is never stored. Legitimate interest, the same as the admin login limit.
- `s4p`: counts kept 13 months. `s7p`: statistics use no cookies or browser storage. `updated` stays "december 2026". `npm run check:dict`.

## Step 6b: Robot check (`robot/tests/06_statistics.robot`, dev only)
- `POST /api/track` sets no `Set-Cookie`. It returns 204 for a bot UA, a foreign `Origin`, an unknown path and a draft work id, and the count for that key doesn't change (read via a guarded dev helper, dev fingerprint only).
- The public page makes no third-party requests (reuse the existing allowed-hosts check from `04_public`).

## Step 7: Wiki
`beliwood-datovy-model` (new table), `beliwood-pravne` (stats model), `beliwood-architektura` (track endpoint + beacon), entry in `beliwood-log.md`.

## Production (only after Filip's go)
Filip: `pg_dump` of prod → then migrate `0004` on prod. Vercel env: nothing new is required (`STATS_DEV` is dev-only, in `.env.local`). Don't push.

## Verification
- `npm run test:unit` (classify), `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run check:dict`.
- `next dev` with `STATS_DEV=1` on the dev DB: browse SK/EN pages + a work detail → rows increment. Logged in → no increment. `bw-no-stats` → none. curl with bot UA, foreign Origin, unknown path, draft work id → 204 and no row. Rapid loop → limiter stops it.
- `/admin/statistiky` on mobile width + desktop, all 3 periods, empty state, no-JS period tabs.
- Network tab: no cookies set and no third-party requests. Existing `npm run test:robot` still green (the sales-words check covers the new privacy text).
