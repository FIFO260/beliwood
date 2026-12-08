"""Robot → scripts/robot-fixture.ts (fáza 4c).

Veci, ktoré cez web urobiť nejde (znova zapnúť povinnú zmenu hesla, vynulovať limit pokusov, nájsť zvyšky po
prerušenom behu, overiť, že súbory fotiek zmizli). Skript má vlastné poistky (dev vetva, len účty „rf…"); táto
knižnica ho len spustí a prečíta jeho jednoriadkový JSON. Výstup neobsahuje heslá ani adresu databázy.
"""

import json
import subprocess

from guards import REPO_DIR, UnsafeRun


def run_fixture(*args: str) -> dict:
    command = [
        "node",
        "--env-file=.env.local",
        "node_modules/.bin/tsx",
        "scripts/robot-fixture.ts",
        *args,
    ]
    done = subprocess.run(command, cwd=REPO_DIR, capture_output=True, text=True, timeout=120)
    lines = [line for line in done.stdout.splitlines() if line.startswith("{")]
    if not lines:
        # stderr môže obsahovať varovanie z guardDatabaseUrl (len odtlačky, nie adresy)
        raise UnsafeRun(f"robot-fixture {args[0]} zlyhal: {done.stderr.strip()[-500:]}")
    answer = json.loads(lines[-1])
    if not answer.get("ok"):
        raise UnsafeRun(f"robot-fixture {args[0]} odmietol: {answer.get('error')}")
    return answer


class fixture:  # noqa: N801
    ROBOT_LIBRARY_SCOPE = "GLOBAL"

    def the_test_account_must_change_its_password(self) -> None:
        run_fixture("arm-password-change")

    def restore_the_test_account_password(self) -> None:
        """Heslo RF_USER späť na RF_PASSWORD (po prerušenom teste povinnej zmeny hesla)."""
        run_fixture("restore-password")

    def clear_the_sign_in_attempts(self, *names_and_ips: str) -> int:
        return run_fixture("clear-attempts", *names_and_ips)["cleared"]

    def works_left_by_the_tests(self) -> list[dict]:
        return run_fixture("leftovers")["works"]

    def which_photo_files_still_exist(self, *urls: str) -> list[str]:
        if not urls:
            return []
        files = run_fixture("files-exist", *urls)["files"]
        return [url for url, exists in files.items() if exists]

    def share_the_photo(self, from_work: str, to_work: str) -> str:
        """Ten istý súbor fotky aj v druhom RF diele; vráti jeho adresu."""
        return run_fixture("share-photo", str(from_work), str(to_work))["url"]

    def end_all_sessions_of_the_test_account(self) -> int:
        return run_fixture("end-sessions")["ended"]

    def the_counted_views(self, path: str = "") -> int:
        """Súčet zobrazení v page_stats_daily (celkom, alebo pre jednu cestu). Len číta."""
        return int(run_fixture("stat-views", *([path] if path else []))["views"])

    def an_unpublished_work_id(self) -> int | None:
        """ID nezverejneného diela v dev DB, alebo None, ak žiadne nie je."""
        return run_fixture("unpublished-work")["id"]
