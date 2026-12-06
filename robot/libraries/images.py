"""Testovacie „fotky" — malé vygenerované PNG (fáza 4c).

Žiadne skutočné ani stock fotky (CLAUDE.md): obrázok je plocha s jemným prechodom farby a krížikom v strede,
aby sa na náhľade dalo poznať, ktorý je ktorý (každý má inú farbu). Len štandardná knižnica (zlib + struct),
žiadny Pillow. Rozmery určujú pomer strán — o ten v testoch ide (pero 1:2, na výšku 3:4, štvorec, …).
"""

import struct
import zlib
from pathlib import Path

RESULTS_DIR = Path(__file__).resolve().parents[1] / "results" / "images"

COLOURS = {
    "red": (176, 64, 48),
    "green": (64, 128, 72),
    "blue": (56, 88, 160),
    "ochre": (190, 140, 60),
    "grey": (110, 110, 110),
}


def _chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


def png_bytes(width: int, height: int, rgb: tuple[int, int, int]) -> bytes:
    r, g, b = rgb
    rows = bytearray()
    cx, cy = width // 2, height // 2
    for y in range(height):
        rows.append(0)  # filter: none
        shade = 0.75 + 0.25 * (y / max(1, height - 1))  # zhora tmavšie → svetlejšie
        line = bytearray()
        for x in range(width):
            if abs(x - cx) < 3 or abs(y - cy) < 3:  # krížik = stred fotky
                line += b"\xf0\xf0\xf0"
            else:
                line += bytes((int(r * shade), int(g * shade), int(b * shade)))
        rows += line
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)  # 8 bit, RGB
    return b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", header) + _chunk(b"IDAT", zlib.compress(bytes(rows), 9)) + _chunk(b"IEND", b"")


def cutout_png_bytes(width: int, height: int, rgb: tuple[int, int, int]) -> bytes:
    """Priehľadné PNG (RGBA) s nepriehľadným „predmetom" v strede — rovnaký rozmer ako testovacia fotka.

    Predmet = zvislý pás uprostred (ako pero na fotke): admin vyžaduje, aby bolo aspoň 5 % bodov priehľadných
    (lib/admin/image.ts → processCutout), tu je priehľadných ~80 %.
    """
    r, g, b = rgb
    rows = bytearray()
    x0, x1 = int(width * 0.4), int(width * 0.6)
    y0, y1 = int(height * 0.1), int(height * 0.9)
    for y in range(height):
        rows.append(0)
        line = bytearray()
        for x in range(width):
            line += bytes((r, g, b, 255)) if x0 <= x < x1 and y0 <= y < y1 else b"\x00\x00\x00\x00"
        rows += line
    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)  # 8 bit, RGBA
    return b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", header) + _chunk(b"IDAT", zlib.compress(bytes(rows), 9)) + _chunk(b"IEND", b"")


class images:  # noqa: N801
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def a_test_photo(self, width: int, height: int, colour: str = "grey") -> str:
        """Vytvorí (alebo znovu použije) PNG s daným rozmerom a farbou; vráti absolútnu cestu."""
        width, height = int(width), int(height)
        RESULTS_DIR.mkdir(parents=True, exist_ok=True)
        path = RESULTS_DIR / f"rf-{colour}-{width}x{height}.png"
        if not path.exists():
            path.write_bytes(png_bytes(width, height, COLOURS[colour]))
        return str(path)

    def a_test_cutout(self, width: int, height: int, colour: str = "ochre") -> str:
        """Priehľadný výrez (PNG RGBA) s rozmerom fotky; vráti absolútnu cestu."""
        width, height = int(width), int(height)
        RESULTS_DIR.mkdir(parents=True, exist_ok=True)
        path = RESULTS_DIR / f"rf-cutout-{colour}-{width}x{height}.png"
        if not path.exists():
            path.write_bytes(cutout_png_bytes(width, height, COLOURS[colour]))
        return str(path)
