#!/usr/bin/env bash
# Jednorazová príprava Robot Framework sady (fáza 4c): lokálne virtuálne
# prostredie so zamknutými závislosťami (requirements.txt, s hashmi), potom
# Node časť knižnice Browser (jej vlastný pripnutý Playwright) a Chromium.
# Treba uv (https://docs.astral.sh/uv/) a Node. Spúšťa sa odkiaľkoľvek: robot/setup.sh
set -euo pipefail
cd "$(dirname "$0")"

uv venv --python 3.13 .venv
uv pip sync --python .venv/bin/python requirements.txt
# POZOR: `rfbrowser init` ZMAŽE doteraz nainštalované prehliadače a nainštaluje len tie, ktoré dostane
# v tom istom volaní → vždy všetky naraz (Chromium na bežné testy, Firefox na test:robot:firefox).
.venv/bin/rfbrowser init chromium firefox
echo "Robot Framework sada je pripravená — spusti: npm run test:robot (musí bežať npm run dev)"
