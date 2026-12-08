# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
BELIWOOD is a personal, non-commercial portfolio of **Matej**'s work in solid wood. **Matej is the author of every piece; Filip Kočiš develops and runs the website** (operator, private person; changed 2026-12-01 — earlier documents assumed Filip was the author). Confirmed audiences (2026-11-29):

- **People from Matej's circle**: friends, family, and acquaintances who get the link and want to see what he has made.
- **Craft enthusiasts**: people interested in wood and woodworking who look for inspiration and want to see pieces and materials up close.
- **Future employers or schools**: people evaluating Matej's craft, and Filip's work on the website itself.

Visitors are **not customers**. Nobody comes here to buy, order, or request a quote, and the site must never treat them as if they did.

## Product Purpose
The site shows Matej's handmade solid-wood pieces and the wood species he works with, and gives one way to get in touch for general questions (e-mail only, info@beliwood.sk, run by Filip). Success means a visitor looks at the work, understands what each piece is and what it is made of, and leaves with an impression of careful, personal craft. Nothing is sold, offered, or priced.

## Positioning
Confirmed by Filip (operator):

- **One person makes everything, by hand.** Every piece is Matej's own work.
- **Solid wood with pronounced grain.** The natural structure of the wood is the subject, not veneer or laminate.
- **Materials are a theme of their own.** The gallery of wood species and textures stands next to the finished pieces, not under them.

## Operating Context
- Public pages in four languages (SK, EN, DE, PL) under `/[lang]/`: home, `/portfolio` (grid of works with category and wood-species filters), `/portfolio/[id]` (photos, material, dimensions, year, description), `/materialy` (wood species and textures as information), `/o-mne`, `/kontakt` (info@beliwood.sk, country), `/ochrana-udajov`.
- Filip manages works, materials, home-page settings, and (planned) visit statistics in `/admin`, often uploading photos from his phone (HEIC → JPEG, ~4 MB limit).
- Rebuild in progress by phases: see `SPEC.md` and `docs/plans/`.

## Capabilities and Constraints
- **No business activity.** Filip is a private person without a trade licence or company ID. No prices, cart, "in stock", orders, order-like forms, shipping, or offers of commissions ("made to measure", "on request", "quote") anywhere: UI, hidden HTML, metadata, OG images, alt text, JSON-LD. Sales code stays behind the `SALES_ENABLED = false` flag; do not delete it.
- **Never reads as a company.** No "our company", "customers", legal entity names; "BeliWood" is only the portfolio's name.
- **Legal requirements** live in `SPEC.md` §14 (GDPR, cookies only strictly necessary, no third-party requests carrying visitor IPs, fonts self-hosted, no embeds without consent, copyright).
- **All copy lives in `dictionaries/*.json`**, in all four languages.
- **Content must work without JavaScript** (SSR text); motion adapts to reduced motion, touch, and weak hardware.
- Stack (existing, kept): Next.js 16 App Router (`proxy.ts`), React 19, TypeScript, Tailwind v4, GSAP, Neon Postgres + Drizzle, Vercel Blob, hosted on Vercel Hobby (fits only while the site stays non-commercial).
- Open: true "About me" text comes from Matej (with his consent to publish his name, photo and text — SPEC §14); the final list of wood species comes from Matej/Filip; until then neutral placeholder text.

## Brand Commitments
- Name: **BELIWOOD** (logo at `public/logo.svg`).
- **Voice: impersonal and descriptive.** Copy mostly describes the works and materials; the author (Matej) speaks about himself only on `/o-mne`. Minimal words, calm, no sales tone, no "we".
- Palette direction: three themes since 2026-12-08 (Filip, at Matej's wish). **Pôvodná** (the original ink / linen / lime / rose) is the **default**; **Tmavá** (black + brick, pinned 2026-11-29) and **Svetlá** (paper) stay. `lime` is allowed again, only in Pôvodná. Exact tokens live in `DESIGN.md`, not here.
- Inspiration sources Filip chose: `docs/ref/odkazy.md` (principles only, never copied).

## Evidence on Hand
- Works and materials data in the Neon DB, managed through `/admin`; photos in Vercel Blob (`uploads/`).
- **Images are placeholders for now.** Filip replaces them with photos of Matej's work through the admin. Never use stock, licensed, hotlinked, or inspiration-site images on the live site (the only exception: dev-only `[ukážka]` samples in `next dev`, see CLAUDE.md).
- **No fabricated facts.** No invented statistics, years, generations, certifications, drying methods, testimonials, or customers. The previous site's counters and claims were removed for this reason. Text about Matej only from Matej, with his consent.

## Product Principles
1. **The work leads.** Photos of pieces and wood are the content; words support them.
2. **Show, never sell.** Every element must survive the question "would this look like an offer?".
3. **Only what is true.** If Matej (about himself and his work) or Filip (about the site) hasn't confirmed it, it isn't on the site.
4. **Material is as worth seeing as the object.** Wood species and grain get their own space.
5. **Calm over noise.** Motion and interaction may delight, but they adapt to the device and never block the content.

## Accessibility & Inclusion
Target WCAG 2.2 AA (SPEC phase 6). Honor `prefers-reduced-motion`; no custom cursor or magnetic effects on touch; content available without JS; alt text in all four languages; no layout shift (CLS < 0.1, LCP < 2.5 s).
