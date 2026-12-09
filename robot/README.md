# BeliWood — Robot Framework acceptance suite

Readable, behaviour-level acceptance tests for BeliWood, a hobby portfolio of solid-wood works with a small admin
(Next.js 16, Neon Postgres, Vercel Blob). The site and the admin are in Slovak; the scenarios are written in English
Given / When / Then, with the Slovak UI texts inside the steps.

```robot
A new work goes from photos to the public portfolio and back out
    Given I start a new work
    When I add the photos    1200×900 red    1200×900 green    1200×900 blue
    Then every photo was stored for the dev environment only
    And the first photo is marked "Hlavná fotka"
    When I name it    RF Stolík
    And I publish it
    Then the work is listed on /sk/portfolio
    ...
    When I delete it permanently
    Then the work is gone from the list
    And its photo files are gone
```

## Why

Until phase 4c every admin journey was checked by hand in the browser. This suite turns those checks into
acceptance criteria a non-developer can read, and adds the rules that are easy to break without noticing: nothing on
the site may sell anything, the author's name stays off the site until he agrees, and the admin refuses anything that
doesn't come from a signed-in person on this site.

## What it covers

![Report of a full run on next dev (6 Dec 2026): 33 tests in 5 suites, all passed](docs/report.png)

| Suite | Journey |
|---|---|
| `01_sign_in` | Name + password; a wrong password gets "Nesprávne meno alebo heslo." (the same for an unknown name); an account from `npm run admin:user` must change its password first; signing out makes the old cookie worthless; "Odhlásiť všade" signs out the other device, not this one |
| `02_works` | "Nové dielo" → photos first → name → Zverejniť → on `/sk/portfolio` → photo order and "Hlavná fotka" carry over to the public page → the list says "3 fotky" → Archivovať hides it (404) → "Zmazať natrvalo" removes it **and its photo files**; on a phone, "Pokračovať na názov ↓" after the first photo |
| `03_framing` | Data-driven table: photo shape × place × mode → crop or whole photo, and the frame (from the real `lib/photoFrame.ts`); end to end: arrow keys move the focal point in the admin, and the public detail page's `object-position` follows |
| `04_public` | SK/EN/DE/PL: every page loads in its language; **no sales words** anywhere in the HTML; the author's name appears 0× while `AUTHOR_NAME_CONFIRMED` is false; old addresses → 308; on a work page the title is never covered by the header and a portrait photo starts below it (1440 and 1920 px); a photo that fails to load shows the blur/tone fallback with no [čoskoro] |
| `05_security` | Without a session: admin pages → sign-in, API → 401; a write from a foreign Origin → 403 even with a valid session; the 11th wrong sign-in in 15 minutes → 429 |
| `06_hero` | The home page cut-out (dragged in the admin over **a photo**; since 8 Dec 2026 each photo has its own) covers the drawn photo exactly at 1440, 1920 and 390 px, after the intro animation (regression of 6 Dec 2026: the intro cleared the cut-out's centring and it sat half its size off); **each site theme shows its own hero photo** (Domov → heroPhotos): a new visitor gets Pôvodná, picking Tmavá in the pill swaps the photo without a reload or a shift, and the choice survives a reload; a phone downloads the hero photo at least as wide as it is drawn in the tall frame (`sizes`, 7 Dec 2026) |
| `07_file_safety` | Photo files are deleted only in their own environment (the running dev server refuses production and preview Blob URLs) and only when no other row still uses them (two works sharing a file: deleting one keeps it) |
| `08_statistics` | Phase 5 visitor counts: `/api/track` sets no cookie and answers 204 to everything (bot, foreign Origin, unknown path, draft work, bad JSON) without counting it; the beacon is one request, the browser keeps no cookie and no storage key for statistics; "Nepočítať toto zariadenie" stops it; no request to other sites. The counting checks need `STATS_DEV=1 npm run dev` (they SKIP otherwise) |
| `09_home_timeline` | The timeline square travels down the line, the line above it brightens and the current year is highlighted — in the full profile and in a forced "lite" session, on `/portfolio` and on the home teaser; timeline photos stay inside the content width; on the home page the photo of a selected work opens its detail (wide: pinned, phone: stacked) and is not a second focusable link |
| `10_production_build` | Only in `npm run test:robot:prod`: `/dev/framing`, `/api/dev/db-fingerprint` and `/api/dev/delete-policy` are 404; a visitor's browser makes **no requests to other sites** |
| `11_back_navigation` | Home → open a work from "Vybrané práce" → back (and forward, back again): the home page is within 20 px of where it was, also inside the pinned section, on a wide screen and a phone; the intro does not replay; nothing at rest sets `overscroll-behavior` (it would block the browser's swipe-back); the mobile menu's scroll lock is released on `pagehide` | A horizontal wheel event (trackpad swipe-back) is not cancelled by the page while a vertical one still is (Firefox/Zen start the swipe from horizontal wheel events the page leaves alone) | Every animation frame after back is logged: the page is never visible at a wrong position or with its smooth content out of step with the scroll (the restore is hidden, then faded in), and nothing is left behind (`data-restoring`, inline opacity) |
| `12_hero_phone` | The home hero title on a phone is stacked (BELI over WOOD, as large as the width allows), above the pen cut-out, "masív" under WOOD: whole and inside the frame at 320, 390 and 430 px; the light theme outlines the title on phones only; on a desktop the title is untouched; the hero `<section>` has no attribute in the browser that the server HTML lacks (hydration) |
| `13_header` | The header as plain words: no border, rounded corner or background on any control, one size (16–17.5 px) at 1440 px in all three themes; logotype centred and nothing overlapping at 1280 and 1440 px; the active page / language / theme / "Pohyb" underlined; transparent over the hero and a flat bar after scrolling off it; phones keep "Menu" (no pill) and plain menu links; the full row only from 1280 px |
| `14_mobile_spacing` | At 390 px the gaps on the home page are tight: works → timeline and about → contact at most 110 px (60 px as built), the contact section and the growth-rings scene shorter than the screen, phone section spacing 60 px; desktop section spacing and the full-screen contact unchanged; each timeline year shown once (no small label beside the marker on a phone) |
| `15_quick_wins` | Hero dim 0.45 only in Pôvodná (0.30 in Tmavá and Svetlá; none in a light hero) with matching cut-out brightness; a phone never requests an image wider than 2048 px and the cut-out is served through `/_next/image`, not raw from the storage; no `aria-label` on a `<p>`; placeholder `[čoskoro]` label contrast ≥ 4.5 in three themes; no header control (phone or desktop) has a background, border or rounded corners |
| `12_hero_phone` | The home hero on a phone: no letter of BELIWOOD is covered by the pen — measured on the real cut-out pixels (canvas) at 360, 390 and 430 px and in all three themes (the title splits around the pen, or goes in front of it if the pen is too wide); on a desktop the title and its variables are untouched, and resizing a phone to desktop puts everything back |

The framing table reads like the specification it is:

```robot
*** Test Cases ***                                      PHOTO        PLACE            MODE (SET)    PHONE         DESKTOP       FRAME
A pen in Vybrané práce is shown whole                   600×1200     Vybrané práce    Auto          celá fotka    celá fotka    pevný
On the timeline even "Celá fotka" crops                 600×1200     Časová os        Celá fotka    výrez         výrez         3:5
A panorama on a phone detail is shown whole             1800×600     Detail           Auto          celá fotka    výrez         pevný
```

The expected values were written from the rules in `docs/plans/faza-4b.md`; every row asks the site's real framing
code (`robot/support/frame.ts` → `lib/photoFrame.ts`). There is no copy of the rules in Python.

### How the "no sales words" check works

Every public page in all four languages is fetched as a search engine gets it: the whole HTML, including React's data
and JSON-LD. The SK words come from the real `SALES_PATTERN` in `lib/salesPhrases.ts`. `robot/support/sales.ts` adds
EN/DE/PL words (price, cart, Warenkorb, bestellen, koszyk, zamów…) plus "košík". The only text left out is the exact
privacy-notice sentence saying the site sells nothing (`privacy.intro`, read from `dictionaries/*.json`).

## Safety: it can only ever touch test data

The suite creates and deletes data, so `libraries/guards.py` refuses to run before a browser opens unless:

- `DATABASE_URL` in `.env.local` is the **Neon dev branch** (fingerprint `311bd0b757`; production `0331b4f6b1` is
  refused by name), and no different `DATABASE_URL` is exported in the shell;
- the **running server** says the same: `GET /api/dev/db-fingerprint` (exists only in `next dev`) returns that
  fingerprint and the `dev/` upload prefix. This checks what the app actually uses, not just the file;
- `BASE_URL` is `http://localhost:<port>`;
- it signs in as the **dedicated test account** `RF_USER` / `RF_PASSWORD`, whose name starts with `rf`. `filip`,
  `matej` and any other name are refused.

Uploads go to the `dev/` Blob prefix, or to local `public/uploads/` when `.env.local` has no Blob token. Each uploaded
photo URL is checked.

Things the web UI can't do go through `scripts/robot-fixture.ts`, which repeats the same guards: turning the forced
password change back on, restoring the test account's password, clearing sign-in attempts, finding leftovers,
checking photo files. It changes only
`RF_USER` and throwaway `rf-…` names. Cleanup only touches works named `RF …` and untitled drafts that `RF_USER`
created (found through the activity log). They are deleted through the admin API, so their photo files go too. This
happens at the start of each admin suite (in case an earlier run was cut short) and again at the end.

Secrets never reach the report. Names and passwords are typed with `Fill Secret`, which reads the environment variable
itself. The temporary password for the forced-change test is generated with `secrets` straight into the environment.
The session cookie is read with the log level at `NONE`. The rate-limit test uses a throwaway name and an address from
the documentation range `203.0.113.x`, so neither the test account nor localhost gets locked. In production that
header is ignored (`lib/auth/clientIp.ts`, unit-tested in `npm run test:unit`).

## Run it

Needs [uv](https://docs.astral.sh/uv/), Node, a `.env.local` pointing at the Neon dev branch, and the test account:

```bash
npm run admin:user      # once: name e.g. rf-robot; then add RF_USER=… and RF_PASSWORD=… to .env.local
robot/setup.sh          # once: .venv with the locked dependencies + Chromium for the Browser library
npm run dev             # the app, in another terminal
npm run test:robot      # unit tests of the suite's Python, then everything except the production build
npm run test:robot:prod # next build → next start :3100 → public + production checks → server stopped
```

Robot needs a stable internet connection, because the dev DB is remote (Neon, Frankfurt). On a flaky network, short connection drops (`ECONNRESET`) fail random steps in the app and the suite alike; rerun the failed suites on a stable connection.

Open `robot/results/report.html` (production run: `robot/results/prod/`). To watch the browser:
`robot/.venv/bin/robot --pythonpath robot/libraries --variable HEADLESS:False --outputdir robot/results robot/tests`.

A run that is cut short leaves nothing broken. The next admin suite deletes its leftover works and photo files,
which was tested by killing a run right after the first upload. It also sets the test account's password back to
`RF_PASSWORD` (`robot-fixture.ts restore-password`, for a run cut short inside the forced-change test) and clears
pending sign-in limits.

If every admin test fails on a click with "navigation to finish" in the log, `next dev` is stuck in a reload loop.
Its Turbopack dev cache has gone stale and it answers each page with "restart". The suite's setup detects this and
says so. The fix is to stop `npm run dev`, delete `.next/dev` and start it again.

## Layout

```
robot/
  requirements.in       direct dependencies, exact versions
  requirements.txt      full lock with hashes (uv pip compile --exclude-newer 2026-11-22: nothing newer than 14 days)
  setup.sh              one-time setup
  run-prod.sh           build + start + production checks + stop
  libraries/            guards.py, fixture.py, api.py, images.py, framing.py, public_site.py (+ test_libraries.py)
  support/              frame.ts, sales.ts: the site's own TypeScript, called from Python
  resources/            common (guards, browser, sign-in, cleanup), works, public keywords
  tests/                one .robot file per journey
  docs/report.png       the screenshot above
  results/              report.html, log.html, failure screenshots, generated test photos (git-ignored)
```

Dependencies: Robot Framework 7.5.1 and Browser library 21.0.0 (Playwright under the hood). They are the same versions
as the Muro2 suite. Every package, direct and transitive, was at least 14 days old when pinned. Test photos are small
PNGs generated with the standard library (`libraries/images.py`), so the suite has no real or stock photos and no
image dependency.

## Firefox / Zen

The suite runs in any Playwright browser: `--variable BROWSER:firefox` (default `chromium`).
`npm run test:robot:firefox` runs the back-navigation and timeline suites (tags `navigation`, `timeline`) in Playwright's
Firefox — the Gecko engine behind Zen. Needs Firefox installed in the library: `robot/setup.sh` installs
`chromium firefox` together (**`rfbrowser init` deletes browsers that are not named in the same call** — running
`rfbrowser init firefox` alone removes Chromium). On the Mac this was written on (Darwin 27.2), Playwright's Firefox 157
refuses to start with any profile folder ("Could not find profile folder"), so the Firefox run has **not** been
executed there; the logic it checks (restore after back, wheel events) is engine-independent JavaScript and is covered
in Chromium.

