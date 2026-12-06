"""Poistky sady — testy vytvárajú a mažú dáta, preto bežia LEN na bezpečnom prostredí (fáza 4c, Filip 2026-12-06).

Pred otvorením prehliadača sa beh odmietne, ak niečo nesedí:
  1) DATABASE_URL v .env.local nie je Neon DEV vetva (odtlačok 311bd0b757) — produkcia (0331b4f6b1) má vlastnú
     hlášku; v termináli exportovaná DATABASE_URL, ktorá sa líši od .env.local, tiež (next dev by použil tú),
  2) BASE_URL nie je lokálny server http://localhost:<port>,
  3) bežiaci server (GET /api/dev/db-fingerprint, len next dev) nehlási ten istý odtlačok a predponu dev/ —
     tým sa overí, kam sa NAOZAJ zapisuje, nie len čo je v súbore,
  4) chýba testovací účet RF_USER / RF_PASSWORD, alebo je to skutočný účet (filip, matej, čokoľvek bez „rf").

„Odtlačok" = prvých 10 znakov SHA-256 z mena servera DB (rovnako ako `npm run db:which`) — nie je to tajomstvo,
adresa ani heslo sa z neho nedajú zistiť. Heslá ostávajú v premenných prostredia; kľúčové slová ich čítajú ako
%{RF_PASSWORD} cez Fill Secret, takže sa nikdy neobjavia v reporte.
"""

import hashlib
import json
import os
import re
import secrets
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

DEV_FINGERPRINT = "311bd0b757"
PROD_FINGERPRINT = "0331b4f6b1"
REAL_ACCOUNTS = {"filip", "matej"}
LOCAL_BASE_URL = re.compile(r"^http://(localhost|127\.0\.0\.1):\d+$")

# koreň repozitára (robot/libraries/guards.py → ../../)
REPO_DIR = Path(__file__).resolve().parents[2]


class UnsafeRun(Exception):
    """Beh by sa dotkol niečoho, čoho nesmie; hláška hovorí, čo opraviť."""

    ROBOT_SUPPRESS_NAME = True


def load_env_file(path: Path) -> dict[str, str]:
    """Jednoduché čítanie .env súboru (KEY=hodnota, # komentáre), bez ďalších balíčkov."""
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def fingerprint(database_url: str) -> str:
    host = urlparse(database_url).hostname or ""
    return hashlib.sha256(host.encode()).hexdigest()[:10]


def check_database_url(from_file: str | None, exported: str | None) -> None:
    if not from_file:
        raise UnsafeRun("DATABASE_URL nie je v .env.local — testy potrebujú Neon dev vetvu.")
    # rovnaké pravidlo ako scripts/_env.ts: exportovaná premenná by next dev prebila .env.local
    if exported and exported != from_file:
        raise UnsafeRun(
            f"DATABASE_URL je exportovaná v termináli (odtlačok {fingerprint(exported)}) a líši sa od .env.local "
            f"({fingerprint(from_file)}) — spusti `unset DATABASE_URL` a reštartuj npm run dev."
        )
    fp = fingerprint(from_file)
    if fp == PROD_FINGERPRINT:
        raise UnsafeRun("DATABASE_URL v .env.local je PRODUKCIA — testy sa produkcie nikdy nedotknú.")
    if fp != DEV_FINGERPRINT:
        raise UnsafeRun(f"DATABASE_URL v .env.local nie je dev vetva (odtlačok {fp}, čakám {DEV_FINGERPRINT}).")


def check_base_url(base_url: str) -> None:
    if not LOCAL_BASE_URL.match(base_url):
        raise UnsafeRun(f"BASE_URL musí byť lokálny server (http://localhost:<port>), nie {base_url!r}.")


def is_test_account(name: str | None) -> bool:
    """Rovnaké pravidlo ako isTestAccountName() v scripts/robot-fixture.ts."""
    if not name:
        return False
    n = name.strip().lower()
    return n.startswith("rf") and n not in REAL_ACCOUNTS


def check_test_account(env: dict[str, str]) -> None:
    missing = [name for name in ("RF_USER", "RF_PASSWORD") if not env.get(name)]
    if missing:
        raise UnsafeRun(
            f"V .env.local chýba {', '.join(missing)} — testovací účet vytvor: npm run admin:user (meno začína „rf“)."
        )
    if not is_test_account(env["RF_USER"]):
        raise UnsafeRun("RF_USER musí začínať „rf“ a nesmie to byť skutočný účet (filip, matej).")


def check_server_answer(answer: dict) -> None:
    fp = answer.get("fingerprint")
    if fp == PROD_FINGERPRINT:
        raise UnsafeRun("Bežiaci server je pripojený k PRODUKČNEJ databáze — zastav ho, testy nespustím.")
    if fp != DEV_FINGERPRINT:
        raise UnsafeRun(f"Bežiaci server hlási inú databázu (odtlačok {fp}) než dev vetvu {DEV_FINGERPRINT}.")
    if answer.get("uploadPrefix") != "dev/" or answer.get("storage") not in ("blob", "local"):
        raise UnsafeRun("Bežiaci server by nahrával fotky mimo dev/ — testy nespustím.")


def ask_running_server(base_url: str) -> dict:
    try:
        with urllib.request.urlopen(f"{base_url}/api/dev/db-fingerprint", timeout=60) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as e:
        raise UnsafeRun(
            f"Server na {base_url} neodpovedá na /api/dev/db-fingerprint (HTTP {e.code}) — beží `npm run dev`?"
        ) from None
    except (urllib.error.URLError, OSError):
        raise UnsafeRun(f"Na {base_url} nebeží server — spusti najprv `npm run dev`.") from None


class guards:  # noqa: N801 — názov, pod ktorým ho Robot importuje
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def _env(self) -> dict[str, str]:
        env_file = REPO_DIR / ".env.local"
        if not env_file.exists():
            raise UnsafeRun(f"{env_file} chýba — skopíruj .env.example a nasmeruj ho na dev vetvu.")
        return load_env_file(env_file)

    def check_the_run_is_safe(self, base_url: str) -> None:
        """Všetky poistky pre sady, ktoré sa prihlasujú a menia dáta (next dev)."""
        env = self._env()
        check_database_url(env.get("DATABASE_URL"), os.environ.get("DATABASE_URL"))
        check_base_url(base_url)
        check_test_account(env)
        check_server_answer(ask_running_server(base_url))
        # tajomstvá do prostredia procesu — kľúčové slová ich čítajú ako %{RF_USER} / %{RF_PASSWORD}
        os.environ["RF_USER"] = env["RF_USER"]
        os.environ["RF_PASSWORD"] = env["RF_PASSWORD"]

    def check_the_read_only_run_is_safe(self, base_url: str) -> None:
        """Poistky pre sady, ktoré len čítajú verejné stránky (aj produkčný build, kde /api/dev/… je 404)."""
        env = self._env()
        check_database_url(env.get("DATABASE_URL"), os.environ.get("DATABASE_URL"))
        check_base_url(base_url)

    def a_throwaway_username(self) -> str:
        """Jednorazové meno pre test limitu — účet s ním neexistuje a testovací účet sa tak nezamkne."""
        return f"rf-limit-{secrets.token_hex(4)}"

    def a_temporary_password(self) -> None:
        """Dočasné heslo pre test povinnej zmeny — len do prostredia (RF_TEMP_PASSWORD), nikdy do logu."""
        os.environ["RF_TEMP_PASSWORD"] = "RF-" + secrets.token_urlsafe(18)
