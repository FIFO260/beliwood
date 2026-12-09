# Fáza 6: Kvalita (výkon, prístupnosť, SEO) — NÁVRH PLÁNU

> **Stav: návrh (2026-12-09), nič z toho nie je opravené.** Vychádza z auditu Lighthouse na produkcii
> (len čítanie). Podľa SPEC §11 bod 6: SEO, WCAG 2.2 AA, výkon, CSP; „Definícia hotovo" SPEC §12.
> Vetva na realizáciu: `faza-6-kvalita` z `main` (po schválení).
>
> **Rýchle výhry hotové 2026-12-09 (vetva `hero-telefon`, rozhodol Filip):** výrezy cez `next/image` (WebP s
> priehľadnosťou, žiadny holý PNG z Blob), najväčší vygenerovaný variant obrázkov 2048 px (`images.deviceSizes` v next.config.ts, nie 3840); `sizes` hero ostáva presné — telefón dostane aspoň kreslenú šírku, najviac 2048 px,
> `aria-label` na úvodnom `<p>` preč (`SplitText aria: "none"`), štítok `[čoskoro]` na dlaždiciach ≥ 6,9 : 1,
> hero dim 0,45 len v Pôvodnej (hlavička ≥ 4,5 : 1). `preconnect` na Blob netreba: prehliadač už nehovorí
> s Blobom priamo (všetko ide cez `/_next/image`). **Lokálny produkčný build /sk po týchto zmenách:**
> mobil výkon 75 → 93 (LCP 8,1 → 3,2 s, váha 2 401 → 1 139 KiB), prístupnosť 93 → 100, agentic 50 → 100;
> počítač výkon 95 → 94 (šum), prístupnosť 97 → 100, váha 2 345 → 917 KiB. Zvyšok (body 3.2, 3.3 okrem
> výrezov a písma, 5, 6 a 7–8 z tabuľky nižšie) ostáva vo fáze 6.

## 1. Ako sa merialo

- **Nástroj:** Lighthouse 13.7.0 (CLI) s Chromiom z Playwrightu (`--headless=new`), všetky kategórie.
  Chrome DevTools MCP som v tejto relácii nemal k dispozícii, preto lokálne CLI (rovnaký engine ako panel
  Lighthouse v DevTools). Spustenie: `npx lighthouse <url> [--preset=desktop] --output=json`.
- **Stránky:** `https://www.beliwood.sk/sk`, `/sk/portfolio`, `/sk/portfolio/1`; každá **mobil + počítač**
  (6 behov, jeden beh na kombináciu). Mobil = predvolené simulované škrtenie (pomalé 4G, 4× spomalenie CPU),
  počítač = preset `desktop`.
- **Čo to NIE je:** jeden beh na kombináciu (rozptyl ±5 bodov výkonu je bežný); simulované laboratórne
  údaje, nie dáta od skutočných návštevníkov. **Produkcia je nasadená verzia — neobsahuje veci z vetiev
  `main`/`hero-telefon`, ktoré ešte neboli nasadené** (nová hlavička, hero na telefóne, obnova polohy,
  medzery na mobile, štatistiky). Čo z nálezov platí aj pre ne, je uvedené nižšie.
- Surové JSON sú len lokálne (každý ~1 MB); súhrn v `docs/ref/lighthouse/2026-12-09-produkcia-suhrn.json`.

## 2. Výsledok (skóre 0–100)

| stránka | zariadenie | výkon | prístupnosť | osvedčené postupy | SEO | agentic* |
|---|---|---|---|---|---|---|
| /sk | mobil | **75** | **93** | 100 | 100 | **50** |
| /sk | počítač | 95 | 97 | 100 | 100 | **50** |
| /sk/portfolio | mobil | 100 | 100 | 100 | 100 | 100 |
| /sk/portfolio | počítač | 99 | 100 | 100 | 100 | 100 |
| /sk/portfolio/1 | mobil | 97 | 100 | 100 | **92** | 100 |
| /sk/portfolio/1 | počítač | 100 | 100 | 100 | 100 | 100 |

\* „Agentic browsing" je nová kategória Lighthouse 13 (prístupnosť pre AI agentov); zlyháva len jedna kontrola,
tá istá ako v prístupnosti (bod 4.1).

**Osvedčené postupy: 100 všade — nič na riešenie** (HTTPS, CSP/hlavičky, žiadne chyby v konzole).

Hlavné metriky: /sk mobil LCP **8,1 s** (simulované; **nameraný skutočný 0,94 s**), FCP 1,1 s, TBT 30 ms,
CLS 0. /sk počítač LCP 1,0 s, TBT 110 ms, CLS 0. Ostatné stránky LCP 0,4–1,7 s, CLS 0 všade.

## 3. Výkon — zlyhávajúce kontroly

### 3.1 Domov na mobile: LCP 8,1 s a skóre 75 (jediná veľká strata)
Simulované LCP je 8,1 s, hoci skutočný (nameraný) je 0,94 s — škrtenie 1,6 Mb/s zaťaží **objem dát**, ktorý sa
musí stiahnuť: stránka má **2,4 MiB, 36 požiadaviek**. Príčiny:
- **Tri výrezy pera (PNG) po ~430 KiB (spolu ~1,3 MiB)** idú ako obyčajné `<img>` priamo z Blob úložiska,
  bez optimalizácie (`image-delivery-insight`: úspora 311 KiB na počítači, 129 KiB na mobile). Sťahujú sa
  všetky tri (po jednom na tému; ostatné témy sa dotiahnu „na pozadí" po načítaní).
- **Fotka hero si pýta šírku 3840 px (220 KiB) aj na telefóne.** `sizes="(max-aspect-ratio: …) 150vh, 100vw"`
  v `heroSizes()` na výške okna 823 px × hustote pixelov 1,75 vyžiada variant `w=3840`; na telefóne stačí
  ~1200–1600 px.
- Fotka hero je správne `fetchpriority=high`, `loading=eager`, objaviteľná v HTML (`lcp-discovery` ok);
  „element render delay" je 609 ms (príčinu — úvodná animácia / hydratácia — treba overiť) — vedľajšie.

### 3.2 `/sk/portfolio` a `/sk/portfolio/[id]` sa vykresľujú dynamicky (bez cache)
- Odpoveď: `cache-control: private, no-cache, no-store`, `x-vercel-cache: MISS`; domov je naopak `HIT`.
- Dôsledky: **žiadna cache na CDN**, a **back/forward cache je zablokovaná** (`bf-cache`: hlavný dokument má
  `no-store`; druhý dôvod: JS požiadavka dostala `Cache-Control: no-store`). TTFB je zatiaľ dobrý (20–30 ms),
  ale pri záťaži alebo pomalej DB to bude zbytočné.
- Treba zistiť, čo stránky robí dynamickými (čítanie `cookies()`/`headers()`/`searchParams`, `fetch` bez cache,
  `export const dynamic`), a vrátiť ich na statické/ISR s `revalidatePath` po zmene v admine (to už existuje).

### 3.3 Ďalšie nálezy (menšie)
| nález | kde | odhad |
|---|---|---|
| **Písmo Ephesis ako TTF (66 KiB)** na každej stránke — slovo „masív" v 4 jazykoch | všetky | woff2 + podmnožina znakov → ~5–10 KiB |
| Zastaraný JavaScript (`legacy-javascript`) v hlavnom chunku `16ei81y43…js` | všetky | ~14 KiB (cieľ prehliadačov / `browserslist`) |
| Nepoužitý JavaScript (2 chunky) | všetky | 24–58 KiB (GSAP/ScrollSmoother len tam, kde treba; dynamický import) |
| Nútené prekreslenie (`forced-reflow`) v tom istom chunku | /sk počítač | 253 ms — súvisí s TBT 110 ms |
| CSS blokuje vykreslenie (2 súbory na domove, 1 inde) | všetky | mobil: ~130–150 ms |
| Nepoužité CSS | /portfolio* mobil | 10 KiB |
| LCP fotka bez `fetchpriority` (`priorityHinted: false`) | /portfolio, /portfolio/1 | overiť prvú fotku (časová os / detail) |
| Chýba `preconnect` na Blob (`rgie8lfsypk12qku.public.blob.vercel-storage.com`) | všetky | pár desiatok ms |
| Speed Index 4,6 s | /portfolio/1 mobil | overiť galériu pod okrajom (lazy) |

## 4. Prístupnosť — zlyhávajúce kontroly

### 4.1 `aria-prohibited-attr` — `aria-label` na `<p>` (domov, mobil aj počítač)
`<p data-reveal="lines" … aria-label="Nábytok a predmety z masívneho dreva…">` v `HomeIntro` (úvodný odsek,
rozdelený po riadkoch kvôli animácii). `aria-label` nesmie byť na `<p>` bez role. Zdvihne aj kategóriu
„agentic" z 50 na 100. Oprava: odstrániť `aria-label` a riadky animovať bez zmeny textu pre čítačku (pôvodný
text v DOM + `aria-hidden` na rozdelených kópiách, alebo `sr-only` kópia).

### 4.2 `color-contrast` — štítok `[čoskoro]` na zástupných dlaždiciach (domov, mobil)
`text-muted` (#a27b76) na tóne dlaždice (#3b453a): **2,68 : 1** (treba 4,5 : 1), 13 px. Týka sa dlaždíc diel
bez fotky (v produkcii „Test preview" a podobné). Oprava: pre štítok na zástupnej ploche použiť token s
dostatočným kontrastom (napr. `--fg` s nižšou nepriehľadnosťou, overiť v troch témach) — tá istá dvojica
farieb platí aj na počítači, Lighthouse tam dlaždicu v zábere nemal (overiť).

### 4.3 Mimo Lighthouse (zmerané samostatne, vetva `hero-telefon`)
Nová hlavička: slová nad fotkou v téme **Pôvodná 3,0 : 1** (počítač) / 3,7 : 1 (telefón); Tmavá 9,9, Svetlá 7,1.
Rozhodnutie o stmavení hero (`--hero-dim` 0,30 → 0,45 dá 4,6 : 1) čaká na Filipa
(`docs/ref/screenshots/header-redesign/`).

## 5. SEO — zlyhávajúce kontroly

- **`meta-description` chýba — `/sk/portfolio/1`, len v jednom z dvoch behov (mobil)**; počítač v poriadku a
  `curl` tag vidí (`<meta name="description" content="Elegantné pero typu Gentleman XL…"/>`). Podozrenie:
  stránka je dynamická a Next posiela metadáta streamovaním až po začiatku tela pre „nebotov" — Lighthouse
  ich pri jednom behu nezachytil (nepotvrdené). Overiť opakovaním (3×) a po prechode na statické/ISR (bod 3.2)
  znova; vyhľadávače dostávajú metadáta v `<head>`, takže skutočné riziko pre SEO je pravdepodobne nízke.
- Popis diela sa v `description` zrezáva na ~140 znakov s „…" (kozmetické; zvážiť rez na hranici slova).
- Všetko ostatné (title, canonical, hreflang, robots, štruktúrované údaje, odkazy) prešlo na 100.

## 6. Návrh poradia prác (po schválení)

| # | balík | dopad | náročnosť |
|---|---|---|---|
| 1 | Výrezy pera: `next/image` (alebo WebP/AVIF pri nahrávaní v admine), na telefóne len výrez viditeľnej témy; `sizes`/`deviceSizes` hero tak, aby telefón nežiadal 3840 px | mobil domov 75 → ~90+, −300 KiB | stredná |
| 2 | `/portfolio` a `/portfolio/[id]` späť na statické/ISR (zistiť príčinu dynamickosti) → CDN, bfcache, metadáta v `<head>` | stabilita, SEO istota, späť/vpred | stredná |
| 3 | `aria-label` na `<p>` v `HomeIntro` (prístupnosť +, agentic 50 → 100) | prístupnosť 93–97 → 100 | malá |
| 4 | Kontrast `[čoskoro]` na zástupných dlaždiciach (3 témy) | prístupnosť | malá |
| 5 | Písmo Ephesis → woff2 + podmnožina; `preconnect` na Blob | −60 KiB, rýchlejšie písmo | malá |
| 6 | JS: cieľ prehliadačov (legacy), dynamický import GSAP pluginov, forced reflow v hlavnom chunku | TBT 110 → <50 ms | stredná |
| 7 | Render-blocking CSS (kritické CSS / menej súborov), nepoužité CSS | −130 ms FCP na mobile | stredná |
| 8 | `fetchpriority` LCP fotky na /portfolio a detaile; Speed Index detailu | mobil portfólio | malá |
| 9 | Rozhodnutie o `--hero-dim` v Pôvodnej (kontrast hlavičky) | prístupnosť | rozhodnutie Filipa |

**Cieľ fázy (návrh):** výkon mobil ≥ 90 na všetkých troch stránkach, prístupnosť 100, SEO 100, agentic 100,
osvedčené postupy 100; CLS ostáva 0. Overenie: tie isté príkazy Lighthouse (3 behy na kombináciu, medián),
`npm run build`, `tsc`, `lint`, `test:robot` aj `test:robot:prod`, ručná kontrola SK/EN/DE/PL.

## 7. Otvorené otázky pre Filipa

1. Nasadiť teraz vetvu `hero-telefon` (+ `main`), aby sa audit zopakoval na aktuálnom kóde? (Niektoré nálezy
   — napr. medzery, hlavička — sa týkajú len nového kódu.)
2. Výrezy pera: nahradiť ich pri nahrávaní WebP/AVIF v admine, alebo ich len servírovať cez `next/image`?
3. Hodnotu `--hero-dim` pre Pôvodnú (0,30 → 0,45?) — pozri 4.3.
4. Má sa `/sk/portfolio` rýchlosťou a cache priblížiť domovu (statické/ISR), aj keby admin po každej zmene
   prestavoval stránky?
