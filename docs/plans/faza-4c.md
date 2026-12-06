# Phase 4c: Robot Framework acceptance suite (branch `faza-4c-robot`, from `faza-4-admin`)

> **Status (2026-12-06): DONE on `faza-4c-robot` — not pushed.** `npm run test:robot` 33/33 twice in a row (the second run proves cleanup), `npm run test:robot:prod` 7/7 (server stopped afterwards), `npm run test:robot:unit` 19, `npm run test:unit` 7. A run killed right after the first upload left an untitled draft + 3 files; the next run removed both. `robot/results` scanned for `RF_PASSWORD` and temporary-password-shaped strings: 0 hits. `tsc`, `lint`, `build` clean. Report screenshot in `robot/README.md`.
>
> Deviations from the plan: the helper command is `files-exist` (local `public/uploads/` or `dev/uploads/` Blob — `.env.local` currently has no Blob token, so `next dev` stores photos locally); `restore-password` was added after the first run (a wrong response matcher let the forced-change test change the password without changing it back — the suite now restores RF_PASSWORD in every admin suite setup); the fingerprint route also reports `storage`; the site library is `public_site.py` (`site` clashes with Python's built-in module); `clientIp` checks `NODE_ENV` before `VERCEL` (a `VERCEL=1` from `vercel env pull` must not turn `next dev` into the production rule).

## Context
Phases 4 and 4b (multi-user admin, works editor "photos first", photo framing) are done but are only checked by hand. Filip wants readable acceptance tests modelled on `~/Muro2/murotwo/robot/`: English Given/When/Then, Slovak UI texts in the steps, a self-contained HTML report. The suite creates and deletes data, so it must only ever run against the Neon **dev** branch and the `dev/` Blob prefix, as a dedicated `rf…` account. Nothing is pushed.

## Decisions (Filip, 2026-12-06)
| Topic | Decision |
|---|---|
| Forced password change | Guarded Node helper `scripts/robot-fixture.ts` re-arms `must_change_password` for RF_USER each run. Password goes RF_PASSWORD → generated temporary → back to RF_PASSWORD, so `.env.local` stays valid. |
| Helper limits | Touches only RF_USER and the throwaway username. Refuses to run at all if RF_USER is `filip`/`matej` or doesn't start with `rf`. Cleanup only targets works whose name starts with `RF ` or untitled drafts created by RF_USER (found through the activity log). |
| DB guard | `.env.local` fingerprint **and** the running server's fingerprint (new dev-only `/api/dev/db-fingerprint`) must both be `311bd0b757`. `0331b4f6b1` (prod) is refused by name. |
| Production build | Separate `npm run test:robot:prod`: `next build` → `next start -p 3100` → public suites + 404 checks → stop. Admin journeys run only on `next dev`. |
| Framing table | Rows call the real `lib/photoFrame.ts` through a small tsx script (no copied logic) + one end-to-end focal point test. |
| Sales words | Every public page × 4 languages, full HTML (incl. RSC payload, JSON-LD). Only the exact privacy disclaimer sentences (read by key from `dictionaries/*.json`) are removed before searching. |
| Third-party requests | Allowed: the app's own origin + the one Blob store host taken from photo URLs. Anything else fails, and the offending URLs go into the report. |

## Security fix found while planning (Filip asked, 2026-12-06)
`lib/auth/rateLimit.ts` `clientIp()` fell back to the client-sent `x-forwarded-for` whenever `x-vercel-forwarded-for` was missing, also in production; the legacy `lib/rateLimit.ts` `getClientIp()` (old login, `/api/order`) read `x-forwarded-for` **first**. Both now go through the pure `lib/auth/clientIp.ts`: on Vercel only `x-vercel-forwarded-for` → `x-real-ip`; production outside Vercel → `"unknown"`; dev/test → `x-real-ip` / `x-forwarded-for` (the rate-limit test relies on it). Unit tests: `lib/auth/clientIp.test.ts`, `npm run test:unit` (node:test via tsx).

## Step 0: Plan and branch
- `git switch -c faza-4c-robot` (from `faza-4-admin`), then save this plan as `docs/plans/faza-4c.md` (same format as `faza-4b.md`, English).
- Filip, by hand: `npm run admin:user` → user `rf-robot` (or any `rf…` name), and add `RF_USER` / `RF_PASSWORD` to `.env.local`. I never see or write the password.

## Step 1: Layout and dependencies (copy of the Muro2 structure)
```
robot/
  requirements.in / requirements.txt   robotframework==7.5.1, robotframework-browser==21.0.0 (same as Muro2,
                                       lock via uv pip compile --exclude-newer 2026-11-22 --generate-hashes: ≥14 days old)
  setup.sh                             uv venv 3.13 → uv pip sync → rfbrowser init chromium
  libraries/  guards.py  api.py  images.py  framing.py  test_libraries.py
  resources/  common.resource  admin.resource  works.resource  public.resource
  support/    frame.ts  (prints resolveFrame/frameRatios JSON for the table)
  tests/      01_sign_in  02_works  03_framing  04_public  05_security  (+ 10_production_build, tag prod)
  docs/report.png
  results/    (git-ignored)
```
- `package.json`: `test:robot` (unit tests of the Python, then `robot --exclude prod … robot/tests`), `test:robot:unit`, `test:robot:prod` (build, start on 3100, `robot --include public --include prod`, always stop the server).
- `.gitignore`: `/robot/.venv/`, `/robot/results/`. Code comments stay in detailed Slovak (CLAUDE.md); the scenarios and README are in English.

## Step 2: Safety (`robot/libraries/guards.py`, before any browser opens)
- `.env.local`: `DATABASE_URL` host → sha256[:10]. Must be `311bd0b757`; `0331b4f6b1` gets a "PRODUCTION" message. If `DATABASE_URL` is exported in the shell and differs, refuse (same rule as `scripts/_env.ts`).
- Running server: `GET {BASE_URL}/api/dev/db-fingerprint` must return `{fingerprint: "311bd0b757", uploadPrefix: "dev/"}`. If it's missing, unreachable or different, refuse.
- `BASE_URL` matches `^http://(localhost|127.0.0.1):\d+$`.
- `RF_USER`, `RF_PASSWORD` present; `RF_USER` starts with `rf` and isn't `filip`/`matej` (case-insensitive). Throwaway username = `rf-limit-<random>`.
- Secrets reach Robot only as `%{ENV}`; typed with `Fill Secret`; the generated temporary password is created under `Set Log Level NONE`.
- `test_libraries.py`: unit tests for every refusal (prod fingerprint, mismatch, exported env, non-local URL, filip/matej/non-rf user).

New app route `app/api/dev/db-fingerprint/route.ts`: `notFound()`/404 unless `NODE_ENV === "development"`. Returns only the 10-character hash and `UPLOAD_PREFIX` (`lib/uploads.ts`), never the URL.

## Step 3: Fixture helper `scripts/robot-fixture.ts` (`node --env-file=.env.local tsx`)
Reuses `guardDatabaseUrl()` (`scripts/_env.ts`) and the fingerprint calculation from `scripts/db-which.ts`. Hard-refuses unless the fingerprint is the dev one and `RF_USER` passes the same rules as above. Subcommands (JSON on stdout, no secrets):
- `arm-password-change`: `must_change_password = true` for RF_USER only.
- `clear-attempts <throwaway>`: deletes `login_attempts` rows for the keys of RF_USER, the throwaway name, and the test IPs (`attemptKeys` from `lib/auth/rateLimit.ts`). Throwaway must start with `rf-`.
- `leftovers`: IDs of works whose `name_sk` starts with `RF `, plus drafts with an empty name whose `create` activity was logged by RF_USER.
- `blobs-exist <url…>`: `head()` from `@vercel/blob` (API, not CDN cache), allowed only for `dev/uploads/` URLs.
- `end-sessions`: deletes RF_USER's sessions (final teardown).

Leftovers are deleted **through the admin API** (archive → `DELETE`), so the existing code also removes the Blob files (`deleteFiles` in `lib/admin/route.ts`). This runs in each admin suite's setup (an interrupted earlier run) and teardown.

## Step 4: Libraries
- `api.py` (stdlib `urllib`, no redirects followed): raw requests where a browser can't help. Foreign `Origin` header, a spoofed `x-forwarded-for` from TEST-NET `203.0.113.x` for the rate limit (`next dev` keeps a client header: `base-server.js` uses `??=`), status, and `Location` for the 308. Session cookie passed in from the Browser context for the "cookie is dead after sign-out" check.
- `images.py`: small generated PNGs with stdlib `zlib` (solid/gradient, labelled colours, given W×H: 600×1200 pen, 900×1200, 1000×1000, 1200×900, 1600×900). No real or stock photos, and no new dependency. They're written to `robot/results/images/`.
- `framing.py`: runs `npx tsx robot/support/frame.ts` once with every table row and parses its JSON.

## Step 5: Suites (Given/When/Then, Slovak texts from `dictionaries/` / the admin dictionary)
- **01_sign_in**: wrong password → "Nesprávne meno alebo heslo." (the same message for an unknown name); forced change → after sign-in lands on `/admin/zmena-hesla`, changes to the temporary password, then back to RF_PASSWORD on the account page; sign-out ends the session (old cookie → API 401, `/admin/diela` → `/admin/login`); "Odhlásiť všade" with two contexts (A signs out everywhere, B's next request → login, A stays in).
- **02_works**: "Nové dielo" → upload 3 generated photos → "Pokračovať na názov" / name `RF Stolík <run>` → Zverejniť → visible on `/sk/portfolio` and its detail → reorder (down/up), "Hlavná fotka" changes the first photo on the public page → list shows "3 fotky" → Archivovať → gone from `/sk/portfolio`, detail 404 → "Zmazať natrvalo" → gone from the list, and `blobs-exist` reports its files are gone. Every uploaded photo URL is checked for the `dev/uploads/` prefix.
- **03_framing**: `Test Template` table `PHOTO RATIO | PLACE | MODE | FRAME RATIO` (hero, selected, timeline, card, detail, gallery × pen 1:2, 3:4, 1:1, 4:3, 16:9). Expected values are written from the rules in `faza-4b.md`; the real TS verifies them. Plus one E2E: a 16:9 RF work, focal point moved with the arrow keys in "Ako sa fotka ukáže" → public detail `object-position` (`--op-d`/`--op-p`) changes accordingly.
- **04_public** (tag `public`): SK/EN/DE/PL × home, portfolio, a work detail, materiály, o-mne, kontakt, ochrana-udajov → 200, correct `<html lang>`, a visible heading. No sales words (`SALES_PATTERN` from `lib/salesPhrases.ts`, read via tsx, + EN/DE/PL list) after removing the exact disclaimer sentences. "Matej" appears 0× while `AUTHOR_NAME_CONFIRMED` is false (read from `lib/author.ts`). `/sk/portfolio/v10` → 308.
- **05_security**: without a session, admin pages → `/admin/login`, `GET /api/admin/works` → 401; write with a foreign Origin → 403 (also on `auth/login`); 11 wrong logins as `rf-limit-…` from a TEST-NET IP → the 11th returns 429; teardown `clear-attempts`.
- **10_production_build** (tag `prod`, only `test:robot:prod`): `/dev/framing` and `/api/dev/db-fingerprint` → 404; on every public page × 4 languages, every request goes only to the own origin or the own Blob host, and the report lists any others. This run is read-only (no admin), so the server-side fingerprint isn't needed; the `.env.local` and localhost guards still apply.

## Step 6: README and docs
- `robot/README.md` in the Muro2 shape: why it exists next to manual checks, the suite table, the data-driven example, the safety section, run instructions, layout, dependencies. `robot/docs/report.png` is a screenshot of `report.html` after a green run (no secrets in it).
- Wiki: a new or updated `beliwood-*` testing page + a `beliwood-log.md` entry. `docs/plans/faza-4c.md` status updated at the end.

## Commit order (no push)
1. docs: plan. 2. `/api/dev/db-fingerprint` + `scripts/robot-fixture.ts`. 3. robot skeleton: requirements, setup, guards + unit tests, npm scripts, .gitignore. 4. suites 01 + 05. 5. suites 02 + 03. 6. suites 04 + 10. 7. README + screenshot + wiki.

## Risks
- Hydration races: copy Muro2's "wait for `__reactProps`" keywords.
- Blob deletion is checked through the API (`head`) because the CDN may still serve the file for a while.
- `revalidatePublic()` should make publish/archive visible at once; if not, the step waits with a bounded retry rather than sleeping.
- The activity log keeps "RF …" entries (history is append-only); this is documented, not deleted.

## Verification
- `robot/setup.sh`, then with `npm run dev` running: `npm run test:robot`. All green, and a second run right after is green too (cleanup works). Kill a run mid-`02_works`, rerun: leftovers removed.
- Negative guard checks: a wrong fingerprint in a copy of the env, `BASE_URL=https://beliwood.sk`, `RF_USER=filip` → each refused before a browser opens (unit tests + one manual run).
- `npm run test:robot:prod` green; the server is stopped afterwards.
- `grep` the `robot/results/` logs for the RF password → 0 hits.
- `npx tsc --noEmit`, `npm run lint`, `npm run build` clean; dev DB row counts (`npm run db:which`) are the same before and after a run.
