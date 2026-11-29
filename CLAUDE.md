@AGENTS.md

# BELIWOOD

Osobné (hobby) portfólio Filipa — práca s masívnym drevom. **Filip nemá živnosť ani IČO** (fyzická osoba). Prebieha **rekonštrukcia** — zadanie je v `SPEC.md` (prečítaj ho pred plánovaním aj kódovaním).

## Záväzné pravidlá
- **Nepredávame a neponúkame služby.** V UI, texte, SEO ani kóde nesmú byť ceny, „do košíka", „skladom", objednávky, objednávkový formulár ani ponuka zákaziek („nábytok na mieru", „na objednávku", „cenová ponuka"). Web nesmie pôsobiť ako firma. Košík/objednávky sú vypnuté za feature flagom, kód nemaž.
- **Právne požiadavky sú v `SPEC.md` §14** (bez podnikania, GDPR, cookies, autorské práva). Každá zmena ich musí dodržať; pri pochybnosti sa Filipa opýtaj.
- Obrázky: žiadne cudzie, hotlinkované ani licencované stock fotky; zatiaľ zástupné, Filip ich vymení cez admin.
- Texty o firme len pravdivé (od Filipa); nevymýšľaj štatistiky, roky ani certifikáty.
- Paleta: **čierna + tehlová** (nová, rozhodnuté 2026-11-29); stará (`ink`, `linen`, `lime`, `rose`) sa nahrádza, `lime` odstrániť. Presné tokeny určí `DESIGN.md`. Inšpirácia: `docs/ref/odkazy.md`.
- Všetky 4 jazyky (SK, EN, DE, PL): text len v `dictionaries/*.json`.
- Animácie sa prispôsobujú zariadeniu (reduced-motion, dotyk, slabý HW); obsah musí fungovať aj bez JS.
- Nikdy neukladaj heslá, tokeny ani `.env.local` do gitu ani do wiki. Tajomstvá do Vercel env nezadávaj ty — povedz Filipovi, čo nastaviť.

## Dizajn: Impeccable
Používaj Impeccable (`/impeccable …`, `PRODUCT.md`, `DESIGN.md`). Pred každou dizajnovou prácou si prečítaj `DESIGN.md`; po úprave stránky spusti detektor a oprav nálezy.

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
