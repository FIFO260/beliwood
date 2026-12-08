@AGENTS.md

# BELIWOOD

Hobby portfólio prác z masívneho dreva. **Autorom diel je Matej**; web vyvíja a prevádzkuje **Filip** (fyzická osoba, **bez živnosti a IČO**). Texty a fotky o Matejovi len od neho a s jeho súhlasom. Prebieha **rekonštrukcia** — zadanie je v `SPEC.md` (prečítaj ho pred plánovaním aj kódovaním).

## Záväzné pravidlá
- **Nepredávame a neponúkame služby.** V UI, texte, SEO ani kóde nesmú byť ceny, „do košíka", „skladom", objednávky, objednávkový formulár ani ponuka zákaziek („nábytok na mieru", „na objednávku", „cenová ponuka"). Web nesmie pôsobiť ako firma. Košík/objednávky sú vypnuté za feature flagom, kód nemaž.
- **Právne požiadavky sú v `SPEC.md` §14** (bez podnikania, GDPR, cookies, autorské práva). Každá zmena ich musí dodržať; pri pochybnosti sa Filipa opýtaj.
- Obrázky: žiadne cudzie, hotlinkované ani licencované stock fotky; zatiaľ zástupné, Filip ich vymení cez admin.
  - **Výnimka len na vývoj (2026-12-01, Filip):** na posúdenie dizajnu smú byť použité kvalitné fotky s voľnou licenciou (Unsplash, Pexels, CC0 z Wikimedia), ale **iba lokálne v `next dev`, nikdy na preview ani v produkcii** (súbory nie sú v gite, takže sa na Vercel ani nedostanú). Stiahnuté lokálne do `public/dev-ukazky/` (v `.gitignore`, necommitovať), so štítkom `[ukážka]`, zdroj/autor/licencia zapísané v `docs/ref/ukazky-zdroje.md`. Radšej textúry a detaily dreva než hotový nábytok, ktorý by sa dal zameniť za Filipovu prácu.
- Texty o firme len pravdivé (od Filipa); nevymýšľaj štatistiky, roky ani certifikáty.
- Paleta: **tri témy** (Filip 2026-12-08, Matejovo prianie): **Pôvodná** (atrament `#0D1321` + ľan `#FFEDDF` + limetka `#C5D86D` + ružovohnedá `#86615C`) je **predvolená** (nová návšteva aj bez JS); **Tmavá** = čierna + tehlová (2026-11-29); **Svetlá** = papier. `lime` je opäť povolená, **len v Pôvodnej téme**; ružovohnedá na atramente nie je na text (3,4 : 1). Komponenty používajú len tokeny z `app/globals.css`. Presné tokeny určí `DESIGN.md`. Inšpirácia: `docs/ref/odkazy.md`.
- Všetky 4 jazyky (SK, EN, DE, PL): text len v `dictionaries/*.json`.
- Animácie sa prispôsobujú zariadeniu (reduced-motion, dotyk, slabý HW); obsah musí fungovať aj bez JS.
- Nikdy neukladaj heslá, tokeny ani `.env.local` do gitu ani do wiki. Tajomstvá do Vercel env nezadávaj ty — povedz Filipovi, čo nastaviť.

## Dizajn: Impeccable
Používaj Impeccable (`/impeccable …`, `PRODUCT.md`, `DESIGN.md`). Pred každou dizajnovou prácou si prečítaj `DESIGN.md`; po úprave stránky spusti detektor a oprav nálezy.

**Voľná ruka (2026-12-01):** Filip dal voľnú ruku na rozloženie, animácie, prvky aj kategórie. Koncept je v `docs/ref/koncept-redizajn.md`. Stav overuj **viditeľným prototypom** v prehliadači, nie len plánom; farby sa rozhodnú porovnaním starej a novej palety naživo.

**Dizajn plánujeme spolu.** Pred fázou 2 (a pred každým vizuálnym rozhodnutím aj neskôr) sa Filipa pýtaj v kolách otázok s možnosťami: paleta a odtiene, typografia, rozloženie každej stránky, hero, portfólio, animácie a interakcie, navigácia, mobil. Nič vizuálne nerozhoduj sám a nič nezapisuj do `DESIGN.md`, kým to Filip neschváli.

## Kód
- Komentáre v kóde po slovensky a podrobne — Filip sa z nich učí (čo aj prečo).
- Pred Next.js kódom čítaj `node_modules/next/dist/docs/` (Next 16: `proxy.ts`, async `params`).
- Mutácie a admin API: auth → validácia → db (`lib/db.ts`) → cleanup. Nedôveruj dátam z klienta.
- „Hotovo" = `npx tsc --noEmit`, `npm run lint`, `npm run build` čisté + ručná kontrola v prehliadači.
- Plány fáz ukladaj do `docs/plans/`. Každá fáza = vlastná vetva.

## Projektová wiki (LLM Wiki)
Wiki je v spoločnom Obsidian vaulte `~/Muro2/vault/`. Stránky BELIWOOD majú prefix `beliwood-`; začni `~/Muro2/vault/wiki/projects/beliwood.md` a `beliwood-plan-rekonstrukcie.md`, pravidlá sú v `~/Muro2/vault/CLAUDE.md`.
- Pravda je vždy kód; ak sa rozchádzajú, oprav wiki.
- Po zmene architektúry, dát, API alebo konvencií aktualizuj príslušnú `beliwood-*` stránku a pripíš záznam do `~/Muro2/vault/wiki/projects/beliwood-log.md`. Spoločné `index`, `overview`, `log` patria Muro — nemeň ich.
- Do wiki nikdy nepíš heslá ani tokeny.
