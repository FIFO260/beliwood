// ============================================================
// lib/uploads.test.ts — kto smie zapisovať a mazať ktoré súbory v Blobe
// ============================================================
// Spustenie: npm run test:unit. Dôvod (2026-12-07): zmizol produkčný
// súbor uploads/1795862626632-… a dev / preview riadky (dev databáza je
// kópia produkcie) ukazujú na produkčné súbory. Produkčný koreň smie
// zmazať LEN produkcia na Verceli; nič iné, ani lokálny `next start`
// s VERCEL_ENV=production z `vercel env pull`.
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { blobBelongsTo, uploadPrefixFor, type BlobEnv } from "./uploads";

const HOST = "https://abc123.public.blob.vercel-storage.com";
const PROD_FILE = `${HOST}/uploads/1795862626632-c18vnizdyll.jpg`;
const PREVIEW_FILE = `${HOST}/preview/uploads/1796591391377-7s3ekx69.jpg`;
const DEV_FILE = `${HOST}/dev/uploads/1796551712358-irmjb3ti.jpg`;

const PRODUCTION: BlobEnv = { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" };
const PREVIEW: BlobEnv = { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" };
const NEXT_DEV: BlobEnv = { NODE_ENV: "development" };
const NEXT_DEV_PULLED: BlobEnv = { NODE_ENV: "development", VERCEL: "1", VERCEL_ENV: "production" };
// lokálny `next start` s premennými z `vercel env pull` (VERCEL_ENV áno, VERCEL nie)
const LOCAL_START_PULLED: BlobEnv = { NODE_ENV: "production", VERCEL_ENV: "production" };
const LOCAL_START: BlobEnv = { NODE_ENV: "production" };

test("predpona: koreň len pre produkciu na Verceli", () => {
  assert.equal(uploadPrefixFor(PRODUCTION), "");
  assert.equal(uploadPrefixFor(PREVIEW), "preview/");
  assert.equal(uploadPrefixFor(NEXT_DEV), "dev/");
  assert.equal(uploadPrefixFor(NEXT_DEV_PULLED), "dev/");
  // lokálny `next start` s VERCEL_ENV=production (bez VERCEL=1) → dev/, nie koreň
  assert.equal(uploadPrefixFor(LOCAL_START_PULLED), "dev/");
  assert.equal(uploadPrefixFor(LOCAL_START), "dev/");
  // preview bez VERCEL=1 (nie na Verceli) → dev/
  assert.equal(uploadPrefixFor({ NODE_ENV: "production", VERCEL_ENV: "preview" }), "dev/");
});

test("produkčný súbor smie zmazať LEN produkcia", () => {
  assert.equal(blobBelongsTo(PROD_FILE, PRODUCTION), true);
  for (const env of [PREVIEW, NEXT_DEV, NEXT_DEV_PULLED, LOCAL_START_PULLED, LOCAL_START]) {
    assert.equal(blobBelongsTo(PROD_FILE, env), false, JSON.stringify(env));
  }
});

test("preview a dev súbory patria len svojmu prostrediu", () => {
  assert.equal(blobBelongsTo(PREVIEW_FILE, PREVIEW), true);
  assert.equal(blobBelongsTo(PREVIEW_FILE, PRODUCTION), false);
  assert.equal(blobBelongsTo(PREVIEW_FILE, NEXT_DEV), false);
  assert.equal(blobBelongsTo(DEV_FILE, NEXT_DEV), true);
  assert.equal(blobBelongsTo(DEV_FILE, PRODUCTION), false);
  assert.equal(blobBelongsTo(DEV_FILE, PREVIEW), false);
});

test("cudzie hosty, podpriečinky a triky s cestou nepatria nikomu", () => {
  for (const env of [PRODUCTION, PREVIEW, NEXT_DEV]) {
    const dir = `${uploadPrefixFor(env)}uploads`;
    assert.equal(blobBelongsTo(`https://evil.example/${dir}/x.jpg`, env), false);
    assert.equal(blobBelongsTo(`http://abc123.public.blob.vercel-storage.com/${dir}/x.jpg`, env), false);
    assert.equal(blobBelongsTo(`${HOST}/${dir}/sub/x.jpg`, env), false);
    assert.equal(blobBelongsTo(`${HOST}/${dir}/../uploads/x.jpg`, env), false);
    assert.equal(blobBelongsTo(`${HOST}/${dir}/%2E%2E/x.jpg`, env), false);
    assert.equal(blobBelongsTo(`${HOST}/${dir}/`, env), false);
    assert.equal(blobBelongsTo("/uploads/x.jpg", env), false); // lokálny súbor nie je Blob
    assert.equal(blobBelongsTo("nie je adresa", env), false);
  }
});
