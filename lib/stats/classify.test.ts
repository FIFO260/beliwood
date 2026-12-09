// ============================================================
// lib/stats/classify.test.ts — test: roboty, zariadenia, povolené cesty
// Spustenie: npm run test:unit
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { isBot, deviceType, normalizePath } from "./classify";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/130.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";

test("roboty a prázdny UA sa nepočítajú, bežné prehliadače áno", () => {
  assert.equal(isBot(null), true);
  assert.equal(isBot(""), true);
  assert.equal(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)"), true);
  assert.equal(isBot("curl/8.4.0"), true);
  assert.equal(isBot("Mozilla/5.0 HeadlessChrome/130.0"), true);
  assert.equal(isBot(IPHONE), false);
  assert.equal(isBot(MAC), false);
});

test("hrubý typ zariadenia", () => {
  assert.equal(deviceType(IPHONE), "mobile");
  assert.equal(deviceType(ANDROID), "mobile");
  assert.equal(deviceType(ANDROID_TABLET), "tablet");
  assert.equal(deviceType(MAC), "desktop");
});

test("povolené verejné cesty", () => {
  assert.deepEqual(normalizePath("/"), { path: "/", kind: "page" });
  assert.deepEqual(normalizePath("/portfolio/"), { path: "/portfolio", kind: "page" });
  assert.deepEqual(normalizePath("/portfolio/12"), { path: "/portfolio/12", kind: "work", workId: 12 });
  assert.deepEqual(normalizePath("/materialy/dub-bahenny"), { path: "/materialy/dub-bahenny", kind: "material" });
});

test("nepovolené cesty → null", () => {
  for (const bad of ["/admin", "/admin/diela", "/dev/framing", "/checkout", "/products/1", "/success",
    "/portfolio/v10", "/portfolio/0", "/portfolio/abc", "/portfolio/12/x", "/sk/portfolio",
    "/portfolio?x=1", "/../etc", "/materialy/A_b", "", "portfolio", 5, null, "/" + "a".repeat(120)]) {
    assert.equal(normalizePath(bad), null, String(bad));
  }
});
