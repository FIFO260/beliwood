#!/usr/bin/env bash
# npm run test:robot:prod — kontroly, ktoré majú zmysel len na PRODUKČNOM builde (fáza 4c):
#   next build → next start na :3100 → verejné sady (tag public) + prod (404 vývojárskych stránok, žiadne
#   požiadavky na cudzie weby) → server sa VŽDY zastaví (aj pri chybe alebo Ctrl+C).
# Nič nezapisuje do databázy (len čítanie verejných stránok); next dev na :3000 môže bežať ďalej —
# Next 16 má pre dev a build oddelené priečinky (.next/dev vs .next).
set -euo pipefail
cd "$(dirname "$0")/.."

PORT=3100
npm run build

npx next start -p "$PORT" > robot/results/next-start.log 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true; wait "$SERVER" 2>/dev/null || true' EXIT

# počkať, kým server odpovedá (najviac ~60 s)
for _ in $(seq 1 60); do
  curl -s -o /dev/null "http://localhost:$PORT/sk" && break
  sleep 1
done

robot/.venv/bin/robot --name "BeliWood acceptance (production build)" --pythonpath robot/libraries \
  --variable "BASE_URL:http://localhost:$PORT" --include public --include prod \
  --outputdir robot/results/prod robot/tests
