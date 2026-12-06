"""Robot → robot/support/frame.ts: rámovanie fotky podľa skutočného lib/photoFrame.ts (fáza 4c).

Každý riadok tabuľky v 03_framing.robot sa spýta reálnej TypeScript funkcie (cez tsx) — žiadna skopírovaná logika.
Očakávané hodnoty v tabuľke sú napísané podľa pravidiel vo faza-4b.md; ak sa kód a pravidlá rozídu, test spadne.
"""

import json
import subprocess
from fractions import Fraction

from guards import REPO_DIR

PLACES = {
    "Hero": "hero",
    "Vybrané práce": "selected",
    "Časová os": "timeline",
    "Karta": "card",
    "Detail": "detail",
    "Galéria": "gallery",
}
FITS = {"Auto": "auto", "Výrez": "cover", "Celá fotka": "contain"}
MODES = {"cover": "výrez", "contain": "celá fotka"}


def _frame(width: int, height: int, place: str, fit: str) -> dict:
    rows = [{"width": width, "height": height, "place": PLACES[place], "fit": FITS[fit]}]
    done = subprocess.run(
        ["node_modules/.bin/tsx", "robot/support/frame.ts", json.dumps(rows)],
        cwd=REPO_DIR,
        capture_output=True,
        text=True,
        timeout=60,
        check=True,
    )
    return json.loads(done.stdout)[0]


def _ratio_text(value: float) -> str:
    """0.6 → „3:5", 1.7777… → „16:9" (najbližší jednoduchý zlomok)."""
    f = Fraction(value).limit_denominator(20)
    return f"{f.numerator}:{f.denominator}"


class framing:  # noqa: N801
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def how_the_site_frames(self, size: str, place: str, fit: str) -> dict:
        """size = „600×1200"; vráti {phone, desktop (výrez / celá fotka), frame („3:5" alebo „pevný")}."""
        width, height = (int(x) for x in size.replace("x", "×").split("×"))
        result = _frame(width, height, place, fit)
        return {
            "phone": MODES[result["phone"]["mode"]],
            "desktop": MODES[result["desktop"]["mode"]],
            "frame": _ratio_text(result["phone"]["ratio"]) if result["shape"] == "photo" else "pevný",
        }
