# BELIWOOD — zadanie rekonštrukcie webu (SPEC)

Zadanie pre rekonštrukciu beliwood.sk. Pracovný dokument pre plánovací režim a implementáciu. Súvisí: `CLAUDE.md` (pravidlá), wiki `~/Muro2/vault/wiki/projects/beliwood-plan-rekonstrukcie.md` (rozhodnutia, nájdené chyby).

Stav: 2026-11-29. Autor: Filip (SK komunikácia, kód a UI texty podľa jazyka).

## 1. Kontext a obmedzenia

- BELIWOOD je **hobby portfólio** prác z masívneho dreva. **Autorom diel je Matej** (ručne vyrobené predmety a nábytok); **Filip** web vyvíja a prevádzkuje ako **fyzická osoba bez živnosti a bez IČO** (zmena 2026-12-01: pôvodne sa predpokladalo, že autorom je Filip). Pôvodne to bol e-shop (ceny, košík, checkout, objednávky).
- **Bez živnosti web nesmie nič predávať ani ponúkať služby.** Môže len **ukazovať tvorbu** (portfólio) a dať kontakt na všeobecné otázky. Nesmie obsahovať ceny, „do košíka", „skladom", „predávame", objednávkový proces, formuláre tváriace sa ako objednávka, ani **ponuku zákaziek** („nábytok na mieru", „výroba na objednávku", „cenová ponuka", „objednajte si"). Web nesmie pôsobiť ako firma (žiadne „naša firma", „zákazníci", obchodné meno).
- Stack (ostáva): Next.js 16 (App Router, `proxy.ts` namiesto middleware), React 19, TypeScript, Tailwind v4, GSAP, Neon Postgres + Drizzle, Vercel Blob, Resend (len ak sa použije), hosting zatiaľ Vercel.
- Pred písaním Next.js kódu čítaj `node_modules/next/dist/docs/` (pozri `AGENTS.md`).
- Prerábame v existujúcom repozitári po častiach (žiadny prepis od nuly). Existujúce dáta a admin sa nestrácajú.

## 2. Ciele

1. Právne bezpečný web: žiadny predaj, žiadne vymyslené údaje, žiadne cudzie fotky, správne GDPR.
2. Nový vizuálny dizajn: moderný, minimalistický, ostré línie, výrazná typografia, fotky ako hlavná téma. **Nová paleta: čierna + tehlová** (pozri 5).
3. Pútavé animácie, ktoré sa prispôsobia zariadeniu a vypnú sa tam, kde by škodili.
4. V `/admin` vidieť návštevnosť (počet návštevníkov, top stránky a diela).
5. Opravené bezpečnostné a kvalitatívne chyby (pozri 8).
6. Všetky 4 jazyky (SK, EN, DE, PL) fungujú rovnako dobre.

## 3. Rozsah

### V rozsahu
- Nový dizajn verejných stránok, nová informačná architektúra.
- Vypnutie predaja (feature flag v kóde), odstránenie cien a košíka z UI.
- Galéria materiálov (z dnešného `/drevo`) bez cien a skladu.
- Portfólio (z dnešných `/kolekcia` a `/products`) ako galéria diel s detailom.
- Kontakt: len e-mail info@beliwood.sk (žiadny formulár, žiadny telefón).
- Admin: správa portfólia a materiálov, nastavenia domovskej stránky, **štatistiky návštev**, opravené prihlásenie.
- SEO, prístupnosť, výkon, nové právne texty.
- Impeccable ako dizajnový nástroj (pozri 9).

### Mimo rozsahu
- Predaj, platby, košík, objednávky (ostávajú vypnuté v kóde, nemazať).
- Kontaktný formulár, newsletter, e-mailové notifikácie.
- Používateľské účty pre návštevníkov.
- Nový hosting (rozhodnutie čaká, pozri 10).

## 4. Informačná architektúra

| route (`/[lang]/…`) | obsah |
|---|---|
| `/` | hero (najsilnejšia fotka diela), výber portfólia, krátky pútavý text o tvorbe, materiály, kontakt |
| `/portfolio` (dnes `kolekcia`) | mriežka všetkých diel, filter podľa kategórie a druhu dreva |
| `/portfolio/[id]` | detail diela: galéria fotiek, materiál, rozmery, rok, popis (bez ceny) |
| `/materialy` (dnes `drevo`) | galéria druhov dreva a štruktúr, parametre ako informácia (druh, charakter), bez cien/skladu |
| `/o-mne` (dnes „O nás") | príbeh a spôsob práce — **len pravdivé údaje od Filipa** |
| `/kontakt` | e-mail, krajina |
| `/ochrana-udajov` (dnes `gdpr`) | prepísané zásady (bez objednávok, s popisom počítadla návštev) |

- Staré cesty (`/products`, `/products/[id]`, `/drevo`, `/kolekcia`, `/checkout`, `/success`) presmerovať 301 na nové; `/checkout` a `/success` vypnúť.
- Pretlmočiť routes aj slovníky pre 4 jazyky; nová route = text vo všetkých `dictionaries/*.json`.
- Správna 404 stránka s kódom 404 (dnes neznáme adresy vracajú domovskú stránku s 200).

## 5. Dizajn

- Smer: **moderný minimalistický** — monochromatická disciplína, ostré rohy, veľa prázdneho priestoru, silná typografia, žiadne ozdoby a „AI slop" (Impeccable detektor má byť čistý).
- **Aktualizácia 2026-12-08 (Filip, Matejovo prianie):** pôvodná paleta (`ink`, `linen`, `lime`, `rose`) sa **vracia ako tretia téma „Pôvodná" a je predvolená**; čierna + tehlová ostáva ako téma „Tmavá", papier ako „Svetlá". `lime` je povolená len v Pôvodnej téme. Návštevník tému prepína v hlavičke (Pôvodná · Tmavá · Svetlá), voľba ostáva len v jeho prehliadači. Plán: `docs/plans/2026-12-08-tema-povodna.md`. Odsek nižšie je pôvodné rozhodnutie z 2026-11-29.
- **Nová paleta (rozhodnuté 2026-11-29): čierna + tehlová.** Inšpirácia: eladiodieste.com (čierne pozadie, tehlový tón) a vandanar.design. Stará paleta (`ink #0D1321`, `linen #FFEDDF`, `lime #C5D86D`, `rose #86615C`) sa **neponecháva**; `lime` sa odstráni úplne.
  - Základ: takmer čierna (navrhnúť odtieň, napr. okolo `#0B0B0B`), tehlová ako hlavný akcent (napr. okolo `#9C4A32`), jemne teplá svetlá neutrálna na text a svetlé plochy (napr. okolo `#EDE6DD`).
  - Uvedené hodnoty sú **len východisko**; presné tokeny určí `DESIGN.md` po prečítaní screenshotov a Impeccable `colorize`, vrátane kontroly kontrastu (WCAG AA).
  - Tokeny nahradia staré v `app/globals.css` a všade, kde sa používajú pevné farby (`#0D1321`, `#FFEDDF`, `#C5D86D`, `#86615C`).
- **Fotky tvoria väčšinu webu (rozhodnuté 2026-11-30).** Ako pri Dieste: veľké fotky cez celú šírku alebo vo veľkých blokoch, text len doplnok. Fotky diel a dreva sú hlavný obsah, rozloženie sa im prispôsobuje (nie naopak).
- **Hnedá farba vychádza z fotiek.** Filipovi sa páči teplá hnedá/tehlová z Dieste fotiek. Návrh na rozhodnutie vo fáze 2:
  - globálny akcent = teplá hnedá blízko tehly (východisko ~`#A55F2D`, presný odtieň podľa Filipových fotiek),
  - **farba z fotky:** pri nahratí fotky v admine sa z nej automaticky vypočíta dominantná teplá farba (napr. `sharp`), uloží sa k dielu a použije sa ako jemný akcent pri danom diele (pozadie pod fotkou, bodka na časovej osi, hover). Fotka sa tým nemení.
- **Konzistentné fotky:** aby web pôsobil zladene, Filip dostane krátky **návod na fotenie** (teplé svetlo, tmavé/neutrálne pozadie, rovnaké uhly, detail kresby dreva) a voliteľne jednotnú jemnú úpravu (teplota, kontrast) — len úprava farieb, nie zmena obsahu fotky; pri výraznej úprave AI ponechať poznámku.
- **Inšpirácia:** `docs/ref/odkazy.md` (Dieste: vrstvený hero, časová os diel, štítok „čoskoro"; Vandana: abstraktný hero reagujúci na kurzor, viditeľný vypínač animácií, číslovaný zoznam diel).
- Fonty: dnes Playfair Display (nadpisy), Inter (text), JetBrains Mono. Zachovať, kým Impeccable `typeset` nenavrhne lepšie zdôvodnenú zmenu; pri maskovaných SplitText nadpisoch držať `leading` ≥ 1.15 (orezávanie písmen).
- **Vzor štýlu:** Filip dodá screenshoty z Pinterestu (priložia sa do `docs/ref/`). Pred návrhom ich prečítať a zhrnúť do `DESIGN.md` (rytmus, mriežka, typografia, pomery fotka/text).
- **Obrázky:** zatiaľ zástupné, **nie cudzie ani licencované stock fotky ani hotlink**. Zástupné = neutrálne generované (jednofarebná plocha s jemnou štruktúrou, SVG vzor dreva) v správnom pomere strán, jednoznačne označiteľné (`placeholder`). Filip ich vymení za vlastné cez admin. Všetky `<Image>` s `alt` v 4 jazykoch.
- Responzivita: mobile-first; veľké monitory (`max-w-[96rem]` alebo nový systém šírok bez medzier po stranách).

## 6. Animácie

- Zachovať charakter súčasných animácií (GSAP, ScrollTrigger, SplitText, plynulý scroll, preloader, kurzor) a pridať **pár nových zaujímavých efektov** na upútanie (navrhnúť v pláne, napr. odhalenie fotiek, paralaxa, horizontálny scroll portfólia).
- **Detekcia zariadenia a prispôsobenie** (jeden modul, napr. `lib/motion.ts` / hook):
  - `prefers-reduced-motion` → žiadne animácie okrem jemných fade.
  - dotykové zariadenie → bez vlastného kurzora a magnetických efektov.
  - slabé zariadenie (`navigator.hardwareConcurrency` ≤ 4, `deviceMemory` ≤ 4, režim šetrenia dát `saveData`, pomerne nízke FPS pri štarte) → zjednodušené/vypnuté ťažké efekty (SplitText, plynulý scroll, 3D/HeroScene).
  - malý viewport → jednoduchšie varianty.
- Preloader len raz za session a nikdy nesmie blokovať obsah dlhšie ako ~1 s; obsah musí byť dostupný aj bez JS (SSR text).
- Žiadny layout shift, Core Web Vitals v zelenom (LCP < 2,5 s, CLS < 0,1).

## 7. Admin (`/admin`)

- Správa **portfólia** (CRUD, viac fotiek na dielo, poradie, „featured") a **materiálov** (CRUD). Polia s cenou/skladom z UI odstrániť; stĺpce v DB zatiaľ ponechať.
- Nastavenia domovskej stránky (výber diel a materiálov, texty o mne) s validáciou tvaru.
- **Štatistiky návštev** (nová záložka):
  - Počet návštev za deň/týždeň/mesiac (graf v čase + súčty).
  - Najnavštevovanejšie stránky a diela (top N).
  - Podiel jazykov a hrubého typu zariadenia (mobil/tablet/počítač) — schválené 2026-12-08. Žiadni „unikátni návštevníci", krajina ani referrer — nepridávať bez schválenia.
- Objednávky: záložka zmizne; tabuľka `orders` ostáva v DB len na čítanie/export, API vypnuté.
- **Prihlásenie (fáza 4, Filip 2026-12-02):** **dva účty** (Filip, Matej) — meno + heslo (scrypt), účty vytvára Filip lokálne skriptom `npm run admin:user`, pri prvom prihlásení povinná zmena hesla (min. 12 znakov). Session uložená v DB (náhodný token, v DB len SHA-256), platnosť **30 dní posuvne**, odhlásenie, „Odhlásiť všade", rate limit (10 pokusov / 15 min na IP aj meno) v DB, bezpečné cookie (`httpOnly`, `sameSite=strict`, `secure`, v produkcii `__Host-`), kontrola `Origin` pri zápisoch. História zmien 90 dní. Starý spoločný `ADMIN_PASSWORD` login bol prechodne povolený a 2026-12-06 odstránený (nový login overený na produkcii pre oba účty).
- **Admin pre mobil (Matej, Android):** spodná lišta Diela / Materiály / Domov / Účet; nové dielo „najprv fotky" (viac fotiek naraz, 3 paralelne, priebeh a opakovanie pre každú, max 20), koncept → zverejniť → archív → natrvalo zmazať len z archívu; tón z palety hlavnej fotky; výrez pre hero (priehľadné PNG, poloha ťahaním/pinchom v % fotky).
- **Texty:** SK povinné, EN/DE/PL voliteľné (prázdne = web ukáže slovenský text s `lang="sk"`). Texty admina sú len po slovensky (`dictionaries/admin.sk.json`).
- **Oddelené prostredia:** zmeny databázy najprv na Neon dev vetve; uploady z `next dev` pod predponou Blob `dev/`.
- Upload fotiek: ponechať kompresiu a HEIC→JPEG v prehliadači, limit ~4 MB; riešiť osirotené súbory; stav Blob store je nejasný (pozri wiki `beliwood-admin-a-upload`).

## 8. Návštevnosť — návrh dát

**Právne rozhodnutie (Filip, 2026-12-08), nahrádza pôvodný návrh s `page_views` a `visitor_hash`:** neukladá sa **žiaden identifikátor návštevníka** — ani denný hash z IP/User-Agent, ani odtlačok prehliadača. Počítajú sa len zobrazenia stránok.

- Tabuľka `page_stats_daily` (Drizzle, migrácia `0004_page_stats`): `day` (deň v čase Europe/Bratislava), `path` (bez jazyka), `lang`, `device` (`mobile`/`tablet`/`desktop`), `work_id` (nullable, pre detail diela), `views`. Primárny kľúč `(day, path, lang, device)`. Žiadne surové riadky; každé zobrazenie = upsert `views + 1`.
- Typ zariadenia sa odvodí z User-Agent na serveri; UA ani IP sa **neukladajú**. Žiadne cookies ani `localStorage` pre štatistiky → cookie lišta netreba. Metrika „unikátni návštevníci" **neexistuje**, len zobrazenia.
- Zber: `POST /api/track` z klienta (`components/StatsBeacon.tsx`, `sendBeacon` po načítaní a pri prechode na inú stránku). Server vždy odpovie 204. Ignoruje: roboty, iný pôvod (`Origin`/`Sec-Fetch-Site`), prihláseného admina, cesty mimo zoznamu verejných stránok, nezverejnené diela. Zapisuje sa len v produkcii (`VERCEL_ENV=production`); lokálne len s `STATS_DEV=1` (do dev databázy).
- Ochrana pred zneužitím: limit 60 zobrazení / 10 min na IP **len v pamäti servera** (`lib/rateLimit.ts`), IP sa nikam nezapisuje.
- Vlastné návštevy: admin sa nepočíta; prepínač „Nepočítať moje návštevy na tomto zariadení" v Účte (príznak `bw-no-stats` v `localStorage` len na zariadení admina, nikdy sa neposiela).
- Admin `/admin/statistiky`: súčty (dnes / 7 d / 30 d / 12 mes.), graf v čase, top 10 stránok a diel, podiel jazykov a zariadení; obdobie `?obdobie=7d|30d|12m`.
- Retencia: súhrny 13 mesiacov, staršie sa mažú pri otvorení stránky štatistík (`pruneStats`).
- Právne: popísané v `/ochrana-udajov` (4 jazyky): anonymné štatistiky, bez cookies, IP len v pamäti na pár minút, oprávnený záujem.

## 9. Bezpečnosť a kvalita (chyby k oprave)

Zdroj: `beliwood-review-2026-11-29` a kontrola živého webu.

Živý web:
- Odstrániť hotlink `cswoods.com` (hero) a Unsplash stock („Náš ateliér"); odstrániť domény z `next.config.ts` `remotePatterns`.
- Odstrániť vymyslené údaje (počítadlá 10+/5/100 %/200+, „z generácie na generáciu", „certifikované", „komorovo sušené", „priamo z pily") — text len po overení Filipom.
- GDPR: prevádzkovateľ je **Filip Kočiš, fyzická osoba**, kontakt info@beliwood.sk (bez adresy a IČO); prepísať podľa nového obsahu (bez objednávok).
- SEO: unikátny `<title>` a meta description na stránku a jazyk, `hreflang`, `sitemap.xml`, `robots.txt`, Open Graph, správna 404.

Kód:
- Objednávky: po vypnutí predaja odstrániť riziká (ceny z klienta, race condition `saveOrders`, `total` integer, neoverený stav objednávky). Kód vypnúť cez flag, neodstraňovať, ale API musí vracať 404/410 a nesmie posielať e-maily.
- `PUT /api/admin/homepage` — validácia tvaru.
- `getWoodProducts`/`getPortfolioItems` — fallback/graceful error pri výpadku DB.
- Admin session a rate limit podľa bodu 7.
- CSP, security headers ponechať a doladiť pre nový obsah; žiadne tajomstvá v kóde, `.env.local` mimo gitu.
- Skontrolovať `npm audit`, aktualizácie závislostí a nepoužívané balíky (`resend`, `zustand`, `heic2any` podľa potreby).

## 10. Impeccable

- Inštalácia v projekte: `npx impeccable install`, potom `/impeccable init` (vznikne `PRODUCT.md`), `/impeccable document` (vznikne `DESIGN.md`), `/impeccable hooks on`.
- `PRODUCT.md`: register = **brand/portfolio**, používatelia = ľudia, ktorí si chcú pozrieť Filipovu tvorbu z masívneho dreva (inšpirácia, záujem o remeslo) — nie zákazníci; princípy: pokoj, fotka vedie, minimum slov, žiadny predajný tón.
- Použiť príkazy: `shape` (náčrt), `critique`, `typeset`, `layout`, `colorize` (iba v rámci palette), `animate`, `adapt`, `harden`, `polish`, `audit`. Pred odovzdaním každej stránky musí byť výstup detektora čistý.

## 11. Fázy (návrh, plánovací režim ich spresní)

0. **Rýchle opravy** (pred redizajnom): odstrániť cudzie fotky a vymyslené štatistiky, doplniť GDPR údaje, vypnúť predajné prvky.
1. **Základ:** Impeccable (`init`, `PRODUCT.md`, `DESIGN.md`), feature flag predaja, zástupné obrázky, nová navigácia a presmerovania.
2. **Dizajnový systém** — začína **kolami otázok s Filipom** (paleta, typografia, rozloženie každej stránky, hero, portfólio, animácie, navigácia, mobil); bez jeho schválenia žiadne vizuálne rozhodnutia. Potom tokeny (farby, typografia, rozostupy), základné komponenty, modul detekcie zariadenia/animácií.
3. **Stránky:** domov, portfólio + detail, materiály, o mne, kontakt, ochrana údajov; 4 jazyky.
4. **Admin:** nový login a session, správa portfólia a materiálov, nastavenia domovskej stránky.
5. **Štatistiky:** `page_views`, zber, admin záložka s grafmi.
6. **Kvalita:** SEO, 404, prístupnosť (WCAG 2.2 AA), výkon, `impeccable audit`, `tsc`/`lint`/`build`, ručný test v prehliadači (mobil + veľký monitor).
7. **Nasadenie:** podľa rozhodnutia o hostingu; migrácia DB (drizzle) s predchádzajúcou zálohou (`pg_dump`).

Každá fáza: samostatná vetva a commit, plán v `docs/plans/`, po dokončení aktualizovať wiki.

## 12. Definícia „hotovo"

`npx tsc --noEmit` · `npm run lint` · `npm run build` čisté; `impeccable` detektor bez nálezov; ručná kontrola v prehliadači (SK/EN/DE/PL, mobil a monitor, prázdne stavy, reduced-motion); žiadne ceny/košík/„skladom" nikde v UI ani v HTML/SEO texte.

## 13. Otvorené otázky

- Pinterest screenshoty štýlu (Filip dodá).
- Hosting: web je nekomerčné hobby portfólio (bez predaja a služieb), čo zodpovedá podmienkam Vercel Hobby → **ostávame na Verceli**, fáza 7 sa zúži na kontrolu. Ak by sa web neskôr stal komerčným (živnosť, predaj, zákazky), treba hosting prehodnotiť.
- ~~Verejný telefón~~ → vyriešené 2026-11-29: **len e-mail**, telefón sa na webe nezverejňuje (Filip je súkromná osoba).
- ~~Meno prevádzkovateľa~~ → vyriešené 2026-11-29: Filip Kočiš (fyzická osoba), info@beliwood.sk.
- Pravdivý text „O mne" a zoznam druhov dreva dodá Filip; dovtedy zástupný neutrálny text.

## 14. Právne požiadavky (checklist)

Filip je fyzická osoba bez živnosti a IČO; web je nekomerčné hobby portfólio. Toto je praktický checklist, nie právna rada — pri pochybnosti (najmä o predaji v minulosti) sa obrátiť na živnostenský úrad alebo daňového poradcu.

**Žiadna podnikateľská činnosť**
- Žiadny predaj, ceny, košík, objednávky, ponuka zákaziek/služieb, doprava, „na požiadanie", cenové ponuky — ani v skrytom HTML, metadátach, OG obrázkoch, alt textoch či JSON-LD.
- Web nepôsobí ako firma: žiadne „naša firma", „zákazníci", „s.r.o.", obchodné meno; „BeliWood" je len názov portfólia.
- Kontakt je na všeobecné otázky, nie na objednávky.

**GDPR / ochrana údajov** (`/ochrana-udajov`, 4 jazyky)
- Prevádzkovateľ: Filip Kočiš, fyzická osoba, info@beliwood.sk (prevádzkuje web; autorom diel je Matej).
- **Matej je na webe uvedený menom (a neskôr fotkou) → treba jeho súhlas** so zverejnením mena, fotky a textu „O mne"; ideálne písomne (stačí e-mail). Texty o ňom len od neho.
- Uviesť len spracúvania, ktoré **naozaj** prebiehajú: e-mailová komunikácia (ak niekto napíše), anonymné štatistiky zobrazení (fáza 5: bez cookies, IP a UA sa neukladajú, žiaden identifikátor návštevníka, len súhrnné počty; IP len v pamäti servera na pár minút pre limit zneužitia), technické logy hostingu, prihlásenie do adminu (Filip a Matej: meno účtu, hash hesla, zoznam prihlásení, hash IP pre limit pokusov, história zmien 90 dní).
- Právny základ, doba uchovávania, práva dotknutej osoby, ÚOOÚ SR, sprostredkovatelia, ktorí sa reálne používajú (Vercel, Neon; Resend len ak sa ešte používa) a prenos mimo EÚ.
- **Cookies:** len nevyhnutné (admin session). Žiadne analytické/marketingové cookies → cookie lišta netreba. Ak by pribudli, najprv súhlas.
- **Žiadne požiadavky na tretie strany s IP návštevníka bez dôvodu:** fonty hostovať lokálne (`next/font`), žiadne Google Fonts CDN, žiadne embedy (YouTube, mapy, sociálne siete) bez súhlasu.
- **Staré objednávky v DB (`orders`):** overené 2026-11-29 — tabuľka je **prázdna (0 riadkov)**, v DB ani v zálohe nie sú osobné údaje zákazníkov. Starý Vercel Blob store skontrolovaný 2026-11-29: `data/orders.json` má 2 B (prázdne pole), osobné údaje tam nie sú. `data/products.json`, `wood.json`, `portfolio.json` sú staré kópie katalógu (aj so starými cenami) vo verejnom store, aplikácia ich už nepoužíva → **zmazané 2026-11-29** so súhlasom Filipa (v store ostali len `uploads/` a logo). Pôvodná poznámka: tabuľka by obsahovala osobné údaje zákazníkov. Bez živnosti nie je dôvod ich držať 10 rokov → zistiť, či sú skutočné alebo testovacie; testovacie zmazať, skutočné uchovať len ak je na to dôvod, inak zmazať. Rovnako zálohy (`.dump`) — uchovávať šifrované a s dátumom vymazania.
- Text o 10-ročnom uchovávaní účtovných dokladov odstrániť (netýka sa fyzickej osoby bez podnikania).

**Autorské práva**
- Len vlastné fotky (alebo neutrálne zástupné), žiadne stock, hotlinky ani obrázky z inšpiračných webov; dizajn inšpiráciou, nie kópiou.
- Fonty s voľnou licenciou (OFL), ikony s kompatibilnou licenciou; licencie zapísať do `docs/`.
- Pri fotkách upravených AI ponechať pravdivú poznámku.

**Bezpečnosť** (aj kvôli GDPR čl. 32)
- Admin heslo silné a len vo Vercel env; session s expiráciou; žiadne tajomstvá v gite.
- Závislosti bez známych kritických zraniteľností (`npm audit`).

**Hosting**
- Vercel Hobby je určený na osobné nekomerčné použitie — vyhovuje, kým web ostáva nekomerčný.
