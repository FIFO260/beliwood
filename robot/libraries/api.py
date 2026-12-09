"""Priame HTTP požiadavky tam, kde prehliadač nepomôže (fáza 4c).

Prehliadač nedovolí nastaviť hlavičku Origin (cudzí web) a vždy nasleduje presmerovania. Bezpečnostné testy
potrebujú presne to: poslať požiadavku „z cudzej stránky", vidieť 308 aj s cieľom, alebo poslať vymyslenú IP
z testovacieho rozsahu 203.0.113.x (RFC 5737) — `next dev` hlavičku x-forwarded-for od klienta ponechá
(lib/auth/clientIp.ts: vo vývoji zámer, v produkcii sa jej neverí).

Len štandardná knižnica (urllib), žiadne ďalšie balíčky. Telo odpovede sa do logu nezapisuje celé.
"""

import json
import urllib.error
import urllib.request


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # noqa: ANN002, ANN003
        return None  # presmerovanie nenasledujeme — test chce vidieť 3xx a Location


_opener = urllib.request.build_opener(_NoRedirect)


class api:  # noqa: N801
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def raw_request(
        self,
        method: str,
        url: str,
        body: dict | None = None,
        origin: str | None = None,
        forwarded_for: str | None = None,
        cookie: str | None = None,
    ) -> dict:
        """Vráti {status, location, body, json} — bez nasledovania presmerovaní."""
        headers = {"Accept": "application/json, text/html"}
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        if origin:
            headers["Origin"] = origin
        if forwarded_for:
            headers["X-Forwarded-For"] = forwarded_for
        if cookie:
            headers["Cookie"] = cookie
        request = urllib.request.Request(url, data=data, method=method.upper(), headers=headers)
        try:
            response = _opener.open(request, timeout=120)
            status, location, raw = response.status, response.headers.get("Location"), response.read()
        except urllib.error.HTTPError as e:
            status, location, raw = e.code, e.headers.get("Location"), e.read()
        text = raw.decode("utf-8", errors="replace")
        try:
            parsed = json.loads(text)
        except ValueError:
            parsed = None
        return {"status": status, "location": location, "body": text, "json": parsed}

    def fetch_html(self, url: str) -> dict:
        """GET stránky ako ju dostane vyhľadávač (celé HTML vrátane RSC dát a JSON-LD)."""
        return self.raw_request("GET", url)

    def track_request(
        self,
        base_url: str,
        body: str,
        user_agent: str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
        origin: str | None = None,
        sec_fetch_site: str = "same-origin",
        forwarded_for: str = "203.0.113.60",
    ) -> dict:
        """POST /api/track ako ho pošle prehliadač (sendBeacon, text/plain). Vráti {status, set_cookie}.
        Hlavičky (User-Agent, Origin, Sec-Fetch-Site) sa dajú podvrhnúť — na to je tento test."""
        headers = {
            "Content-Type": "text/plain;charset=UTF-8",
            "User-Agent": user_agent,
            "Origin": origin or base_url,
            "Sec-Fetch-Site": sec_fetch_site,
            "X-Real-IP": forwarded_for,
        }
        request = urllib.request.Request(base_url + "/api/track", data=body.encode(), method="POST", headers=headers)
        try:
            response = _opener.open(request, timeout=60)
            status, cookie = response.status, response.headers.get("Set-Cookie")
        except urllib.error.HTTPError as e:
            status, cookie = e.code, e.headers.get("Set-Cookie")
        return {"status": status, "set_cookie": cookie}
