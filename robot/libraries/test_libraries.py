"""Jednotkové testy vlastného Pythonu sady (fáza 4c): každá poistka musí naozaj odmietnuť.

Spustenie: npm run test:robot:unit (beží aj pred každým npm run test:robot).
Nepripája sa k databáze ani k serveru — skúša len rozhodovanie poistiek.
"""

import hashlib
import struct
import unittest
import zlib

from guards import (
    DEV_FINGERPRINT,
    PROD_FINGERPRINT,
    UnsafeRun,
    check_base_url,
    check_database_url,
    check_server_answer,
    check_test_account,
    fingerprint,
    is_test_account,
)
from images import cutout_png_bytes, png_bytes
from public_site import public_site


DEV_URL = "postgresql://u:p@dev-host.example/db"
OTHER_URL = "postgresql://u:p@other-host.example/db"


class Fingerprints(unittest.TestCase):
    def test_fingerprint_is_sha256_of_the_host_only(self):
        expected = hashlib.sha256(b"dev-host.example").hexdigest()[:10]
        self.assertEqual(fingerprint(DEV_URL), expected)
        # heslo ani databáza odtlačok nemenia
        self.assertEqual(fingerprint("postgresql://x:y@dev-host.example/other"), expected)

    def test_constants_have_the_documented_values(self):
        self.assertEqual(DEV_FINGERPRINT, "311bd0b757")
        self.assertEqual(PROD_FINGERPRINT, "0331b4f6b1")


class DatabaseGuard(unittest.TestCase):
    def setUp(self):
        # skutočné hosty nepoznáme (a nechceme ich v kóde) — odtlačok podstrčíme
        import guards

        self.guards = guards
        self.original = guards.fingerprint
        table = {DEV_URL: DEV_FINGERPRINT, OTHER_URL: "aaaaaaaaaa", "prod": PROD_FINGERPRINT}
        guards.fingerprint = lambda url: table.get(url, "bbbbbbbbbb")

    def tearDown(self):
        self.guards.fingerprint = self.original

    def test_dev_branch_is_accepted(self):
        check_database_url(DEV_URL, None)
        check_database_url(DEV_URL, DEV_URL)  # exportovaná, ale rovnaká

    def test_production_is_refused_by_name(self):
        with self.assertRaisesRegex(UnsafeRun, "PRODUKCIA"):
            check_database_url("prod", None)

    def test_any_other_database_is_refused(self):
        with self.assertRaisesRegex(UnsafeRun, "nie je dev vetva"):
            check_database_url(OTHER_URL, None)

    def test_missing_url_is_refused(self):
        with self.assertRaises(UnsafeRun):
            check_database_url(None, None)

    def test_a_different_exported_url_is_refused(self):
        with self.assertRaisesRegex(UnsafeRun, "exportovaná"):
            check_database_url(DEV_URL, OTHER_URL)


class BaseUrlGuard(unittest.TestCase):
    def test_local_servers_are_accepted(self):
        check_base_url("http://localhost:3000")
        check_base_url("http://127.0.0.1:3100")

    def test_anything_else_is_refused(self):
        for url in ("https://beliwood.sk", "http://localhost", "https://localhost:3000", "http://192.168.1.5:3000",
                    "http://localhost:3000.evil.example", "http://beliwood.vercel.app"):
            with self.subTest(url=url), self.assertRaises(UnsafeRun):
                check_base_url(url)


class TestAccountGuard(unittest.TestCase):
    def test_rf_accounts_are_accepted(self):
        for name in ("rf-robot", "RF_test", "rfbot"):
            with self.subTest(name=name):
                self.assertTrue(is_test_account(name))
                check_test_account({"RF_USER": name, "RF_PASSWORD": "x" * 12})

    def test_real_and_other_accounts_are_refused(self):
        for name in ("filip", "matej", "Filip", " MATEJ ", "admin", "robot", "", None):
            with self.subTest(name=name):
                self.assertFalse(is_test_account(name))
                with self.assertRaises(UnsafeRun):
                    check_test_account({"RF_USER": name or "", "RF_PASSWORD": "x" * 12})

    def test_missing_password_is_refused(self):
        with self.assertRaisesRegex(UnsafeRun, "RF_PASSWORD"):
            check_test_account({"RF_USER": "rf-robot"})


class RunningServerGuard(unittest.TestCase):
    def test_dev_server_is_accepted(self):
        check_server_answer({"fingerprint": DEV_FINGERPRINT, "uploadPrefix": "dev/", "storage": "local"})
        check_server_answer({"fingerprint": DEV_FINGERPRINT, "uploadPrefix": "dev/", "storage": "blob"})

    def test_production_database_is_refused(self):
        with self.assertRaisesRegex(UnsafeRun, "PRODUKČNEJ"):
            check_server_answer({"fingerprint": PROD_FINGERPRINT, "uploadPrefix": "dev/", "storage": "blob"})

    def test_uploads_outside_dev_are_refused(self):
        for prefix in ("", "preview/", None):
            with self.subTest(prefix=prefix), self.assertRaises(UnsafeRun):
                check_server_answer({"fingerprint": DEV_FINGERPRINT, "uploadPrefix": prefix, "storage": "blob"})


class FirstPartyRequests(unittest.TestCase):
    BASE = "http://localhost:3100"
    OWN_BLOB = "https://abc123.public.blob.vercel-storage.com/uploads/x.jpg"

    def foreign(self, *requests):
        return public_site().requests_to_other_sites(list(requests), self.BASE)

    def test_own_origin_and_inline_data_are_first_party(self):
        self.assertEqual(self.foreign(f"{self.BASE}/sk", f"{self.BASE}/_next/static/a.js", "data:image/png;base64,x"), [])

    def test_the_blob_host_of_our_photos_is_first_party(self):
        image = f"{self.BASE}/_next/image?url={self.OWN_BLOB}&w=640&q=75"
        direct = "https://abc123.public.blob.vercel-storage.com/uploads/y.jpg"
        self.assertEqual(self.foreign(image, direct), [])

    def test_other_hosts_are_foreign(self):
        other_blob = "https://zzz999.public.blob.vercel-storage.com/x.jpg"
        fonts = "https://fonts.googleapis.com/css2?family=Inter"
        self.assertEqual(self.foreign(other_blob, fonts, "http://localhost:3000/x"), sorted([other_blob, fonts, "http://localhost:3000/x"]))


class GeneratedPhotos(unittest.TestCase):
    def test_png_has_the_requested_size_and_valid_crc(self):
        data = png_bytes(30, 60, (10, 20, 30))
        self.assertTrue(data.startswith(b"\x89PNG\r\n\x1a\n"))
        length, kind = struct.unpack(">I4s", data[8:16])
        self.assertEqual(kind, b"IHDR")
        width, height = struct.unpack(">II", data[16:24])
        self.assertEqual((width, height), (30, 60))
        crc = struct.unpack(">I", data[16 + length : 20 + length])[0]
        self.assertEqual(crc, zlib.crc32(data[12 : 16 + length]) & 0xFFFFFFFF)


    def test_cutout_is_rgba_with_mostly_transparent_pixels(self):
        data = cutout_png_bytes(20, 10, (1, 2, 3))
        width, height, depth, colour_type = struct.unpack(">IIBB", data[16:26])
        self.assertEqual((width, height, depth, colour_type), (20, 10, 8, 6))
        length = struct.unpack(">I", data[33:37])[0]
        raw = zlib.decompress(data[41 : 41 + length])
        alphas = [raw[row * (1 + 20 * 4) + 1 + x * 4 + 3] for row in range(10) for x in range(20)]
        self.assertGreater(alphas.count(0) / len(alphas), 0.5)
        self.assertIn(255, alphas)


if __name__ == "__main__":
    unittest.main()
