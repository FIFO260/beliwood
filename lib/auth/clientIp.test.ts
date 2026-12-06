// ============================================================
// lib/auth/clientIp.test.ts — jednotkový test: komu veríme IP adresu
// ============================================================
// Spustenie: npm run test:unit  (vstavaný node:test cez tsx, bez
// ďalších balíčkov). Hlavná vec: v PRODUKCII sa nikdy nepoužije
// x-forwarded-for, ktorú poslal klient — inak by sa limit pokusov
// o prihlásenie dal obísť inou „IP" pri každom pokuse.
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp } from "./clientIp";

const h = (values: Record<string, string>) => new Headers(values);
const VERCEL = { NODE_ENV: "production", VERCEL: "1" };
const SELF_HOSTED_PROD = { NODE_ENV: "production" };
const DEV = { NODE_ENV: "development" };

test("na Verceli sa berie x-vercel-forwarded-for, nie podvrhnutá x-forwarded-for", () => {
  const headers = h({ "x-vercel-forwarded-for": "198.51.100.7", "x-forwarded-for": "203.0.113.9" });
  assert.equal(clientIp(headers, VERCEL), "198.51.100.7");
});

test("na Verceli bez x-vercel-forwarded-for záloha x-real-ip, nikdy x-forwarded-for", () => {
  assert.equal(clientIp(h({ "x-real-ip": "198.51.100.8", "x-forwarded-for": "203.0.113.9" }), VERCEL), "198.51.100.8");
  assert.equal(clientIp(h({ "x-forwarded-for": "203.0.113.9" }), VERCEL), "unknown");
});

test("produkcia mimo Vercelu neverí žiadnej hlavičke od klienta", () => {
  const headers = h({ "x-forwarded-for": "203.0.113.9", "x-real-ip": "203.0.113.10" });
  assert.equal(clientIp(headers, SELF_HOSTED_PROD), "unknown");
});

test("rôzne podvrhnuté x-forwarded-for v produkcii dajú to isté počítadlo", () => {
  const a = clientIp(h({ "x-forwarded-for": "203.0.113.1" }), VERCEL);
  const b = clientIp(h({ "x-forwarded-for": "203.0.113.2" }), VERCEL);
  assert.equal(a, b);
});

test("vo vývoji sa x-forwarded-for použije (Robot test limitu na tom stavia)", () => {
  assert.equal(clientIp(h({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }), DEV), "203.0.113.5");
  assert.equal(clientIp(h({}), DEV), "unknown");
});

test("VERCEL=1 z `vercel env pull` v .env.local nezmení vývoj na produkčné pravidlo", () => {
  const headers = h({ "x-forwarded-for": "203.0.113.5" });
  assert.equal(clientIp(headers, { NODE_ENV: "development", VERCEL: "1" }), "203.0.113.5");
});

test("produkcia, kde VERCEL nie je \"1\", neverí žiadnej hlavičke od klienta", () => {
  assert.equal(clientIp(h({ "x-forwarded-for": "203.0.113.5" }), { NODE_ENV: "production", VERCEL: "0" }), "unknown");
});
