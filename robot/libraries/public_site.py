"""Verejný web pre Robot sady 04_public a 10_production_build (fáza 4c).

- zoznam stránok (každá v 4 jazykoch), vrátane prvého zverejneného diela a materiálu z aktuálnej databázy,
- predajné slová cez robot/support/sales.ts (skutočný SALES_PATTERN z lib/salesPhrases.ts + EN/DE/PL),
- prepínač mena autora z lib/author.ts (AUTHOR_NAME_CONFIRMED) — čítaný zo súboru, nie odpísaný.
"""

import json
import re
import subprocess
from urllib.parse import parse_qs, urlparse

from api import api
from guards import REPO_DIR

LANGUAGES = ("sk", "en", "de", "pl")
STATIC_PAGES = ("", "/portfolio", "/materialy", "/o-mne", "/kontakt", "/ochrana-udajov")

_api = api()


def _first_link(base_url: str, lang: str, section: str) -> str | None:
    body = _api.fetch_html(f"{base_url}/{lang}/{section}")["body"]
    match = re.search(rf'href="/{lang}/{section}/([0-9a-z-]+)"', body)
    return f"/{section}/{match.group(1)}" if match else None


class public_site:  # noqa: N801
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def the_public_pages(self, base_url: str) -> list[str]:
        """Všetky verejné stránky vo všetkých jazykoch, napr. /sk, /sk/portfolio, /sk/portfolio/1 …"""
        pages: list[str] = []
        for lang in LANGUAGES:
            paths = list(STATIC_PAGES)
            for section in ("portfolio", "materialy"):
                detail = _first_link(base_url, lang, section)
                if detail:
                    paths.append(detail)
            pages += [f"/{lang}{path}" for path in paths]
        return pages

    def sales_words_in(self, html: str, lang: str) -> list[str]:
        done = subprocess.run(
            ["node_modules/.bin/tsx", "robot/support/sales.ts", lang],
            cwd=REPO_DIR,
            input=html,
            capture_output=True,
            text=True,
            timeout=60,
            check=True,
        )
        return json.loads(done.stdout)["hits"]

    def the_author_name_switch(self) -> dict:
        """{confirmed: bool, name: str} zo súboru lib/author.ts."""
        source = (REPO_DIR / "lib" / "author.ts").read_text(encoding="utf-8")
        confirmed = re.search(r"AUTHOR_NAME_CONFIRMED\s*=\s*(true|false)", source)
        name = re.search(r'const AUTHOR_NAME\s*=\s*"([^"]+)"', source)
        if not confirmed or not name:
            raise AssertionError("lib/author.ts: AUTHOR_NAME_CONFIRMED / AUTHOR_NAME sa nenašli")
        return {"confirmed": confirmed.group(1) == "true", "name": name.group(1)}

    def html_lang_of(self, html: str) -> str | None:
        match = re.search(r'<html[^>]*\slang="([^"]+)"', html)
        return match.group(1) if match else None

    def requests_to_other_sites(self, requests: list[str], base_url: str) -> list[str]:
        """Požiadavky mimo tento web. Povolené: vlastný pôvod (localhost:port), data:/blob: a ten Blob host,
        z ktorého sú NAŠE fotky — zistí sa z /_next/image?url=… (server si fotku stiahne sám). Akýkoľvek iný
        *.blob.vercel-storage.com aj všetko ostatné (fonty, analytika, CDN) je cudzie."""
        own = urlparse(base_url).netloc
        photo_hosts = set()
        for url in requests:
            parsed = urlparse(url)
            if parsed.netloc == own and parsed.path == "/_next/image":
                photo = parse_qs(parsed.query).get("url", [""])[0]
                host = urlparse(photo).hostname
                if host and host.endswith(".blob.vercel-storage.com"):
                    photo_hosts.add(host)
        foreign = set()
        for url in requests:
            if url.startswith(("data:", "blob:")):
                continue
            parsed = urlparse(url)
            if parsed.netloc == own or parsed.hostname in photo_hosts:
                continue
            foreign.add(url)
        return sorted(foreign)
