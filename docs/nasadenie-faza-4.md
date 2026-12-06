# Nasadenie fázy 4 (+ 4b rámovanie fotiek) na produkciu — postup

Pravidlo (Filip 2026-12-02): databáza sa mení **najprv na dev vetve** (hotové), na produkciu až pri nasadení, **po čerstvej zálohe**. Nič z toho nespúšťa Claude — kroky robí Filip.

## Pred nasadením
1. Overiť na dev vetve: prihlásenie, nahrávanie fotiek, výrez, verejné stránky (hotovo / ide sa overiť v prehliadači).
2. Čerstvá záloha **produkcie** (zašifrovaná, s dátumom vymazania, mimo repozitára):
   `pg_dump "<produkčná adresa z Neon>" -Fc -f beliwood-prod-YYYY-MM-DD.dump`
3. Vo Verceli skontrolovať premenné (názvy v `.env.example`): `DATABASE_URL` produkcie, Blob store pripojený k Production aj Preview (bez `BLOB_READ_WRITE_TOKEN` — pozri krok 5 nižšie). Preview nasadenia **nesmú** mieriť na produkčnú databázu, ak sa majú testovať migrácie.

## Migrácia produkčnej databázy (jednorazovo, lokálne)
V termináli dočasne nasmeruj `.env.local` na **produkciu** (alebo spusti s exportovanou `DATABASE_URL` a `--allow-exported-env`) a skontroluj odtlačok `npm run db:which` = **`0331b4f6b1`** (produkcia).

```
npm run db:baseline            # skúšobný beh
npm run db:baseline -- --yes   # označí 0000_baseline ako použitý (nič nespúšťa)
npm run db:migrate             # spustí 0001_admin (len pridáva tabuľky) a 0002_photo_framing
                               # (len pridáva stĺpce fit, focal_x, focal_y, blur_data do work_photos)
npm run db:migrate-works       # skúšobný beh presunu starých dát (pozri riadky ✂ nižšie)
npm run db:migrate-works -- --yes
npm run db:backfill-blur       # rozmazané miniatúry pre presunuté fotky (len ČÍTA súbory,
                               # zapisuje len blur_data tam, kde chýba; dá sa pustiť znova)
npm run db:clean-sales         # poistka: nájde predajné vety, ktoré v texte ostali
npm run admin:user             # účet pre Filipa a pre Mateja (dočasné heslo)
```

**Predajné vety v starých textoch** (web nič nepredáva ani neponúka — CLAUDE.md, SPEC §14): `db:migrate-works` pri kopírovaní popisov **zahodí vety s predajnou frázou** (dodať, objednať, cena, skladom, na mieru, na objednávku, zákazka, predaj, kúpiť, ponúkať, poštovné, doprava, €…; zoznam v `lib/salesPhrases.ts`) a vypíše ich v časti **ODSTRÁNENÉ PREDAJNÉ VETY** — v skúšobnom behu aj pri zápise. Známy prípad: pero #1, veta „Možnosť dodať s kvalitnou náplňou značky Schmidt." Skontroluj výpis pred `--yes`. `db:clean-sales` je rovnaká kontrola nad už uloženými textami (skúšobný beh bez `--yes`; po migrácii má hlásiť „Žiadne predajné vety"). Filter nehľadá význam, len frázy — texty, ktoré Matej píše v admine, treba čítať očami.
Každý skript na začiatku vypíše odtlačok databázy — musí byť **`0331b4f6b1`**. Ak `db:backfill-blur` niektorú fotku preskočí (napr. súbor sa nedá stiahnuť), web funguje aj bez nej (pod „celou fotkou" je potom tón diela); stačí skript pustiť znova.

Potom vrátiť `.env.local` na dev vetvu.

## Kontrola na Vercel preview (pred zlúčením do `main`)
Preview musí bežať na **Neon dev vetve** (odtlačok `311bd0b757`), nikdy na produkčnej databáze. Nastaví Filip:
1. Vercel → projekt BELIWOOD → **Settings → Environment Variables**.
2. Nájsť existujúcu `DATABASE_URL`. Ak má zaškrtnuté viac prostredí (Production + Preview + Development), cez **⋯ → Edit** nechať zaškrtnuté **len Production** a uložiť.
3. **Add New**: kľúč `DATABASE_URL`, hodnota = connection string **dev vetvy** z Neon konzoly (Branches → dev → Connect, pooled), Environments: **len Preview**. Voliteľne „Git Branch" = `faza-4-admin`, ak má platiť len pre túto vetvu.
4. Neon integrácia: **nie je nainštalovaná** (kontrola 2026-12-06, Settings → Integrations je prázdne) → `DATABASE_URL` nastavuje len ručná hodnota z krokov 2–3. Ak by sa integrácia niekedy pridala, nesmie sama nastavovať `DATABASE_URL` pre Preview popri ručnej hodnote.
5. **Blob: žiadny token sa nepridáva.** Store `beliwood-blob` je k projektu **pripojený** (Storage → beliwood-blob → Production + Preview) a `BLOB_READ_WRITE_TOKEN` v projekte **nie je** (kontrola 2026-12-06). Pripojený store dáva aplikácii `BLOB_STORE_ID` a krátkodobý OIDC token (`VERCEL_OIDC_TOKEN` / hlavička `x-vercel-oidc-token`); `@vercel/blob` 2.4 ich pri `put` / `del` / `list` / `head` použije sám (`resolveBlobAuth`), keď token chýba. Aplikácia zapína Blob podmienkou `BLOB_READ_WRITE_TOKEN || BLOB_STORE_ID` (`lib/admin/image.ts`, `app/api/admin/maintenance/orphans/route.ts`), takže funguje aj bez tokenu.
   - Skontrolovať: v Environment Variables je **`BLOB_STORE_ID`** zaškrtnuté pre **Production aj Preview**. Ak by chýbalo, aplikácia by fotku skúsila uložiť na disk funkcie (na Verceli len na čítanie) → nahrávanie zlyhá s „Niečo sa pokazilo".
   - Token **nepridávať** — dva spôsoby prístupu naraz len mätú (pri oboch má prednosť OIDC).
   - Predpona podľa prostredia ostáva: preview → `preview/uploads/…`, produkcia → `uploads/` (`lib/uploads.ts`).
6. `git push origin faza-4-admin` (robí Filip) → Vercel vytvorí preview. Ak sa premenné menili po poslednom builde: Deployments → posledný preview → **Redeploy**.
7. Na preview: prihlásiť sa (účty sú v dev databáze), nahrať testovaciu fotku a v jej adrese overiť `/preview/uploads/`; prejsť editor rámovania a verejné stránky na mobile aj počítači.

Predpony v Blobe (jeden store pre všetko): `next dev` → `dev/uploads/`, preview → `preview/uploads/`, produkcia (`VERCEL_ENV=production`) → `uploads/`. Neznáme prostredie ide do `dev/` (poistka). Mazanie aj „Vyčistiť nepoužité súbory" pracujú len v rámci predpony aktuálneho prostredia. Preview a `next dev` zdieľajú dev databázu: súbor nahraný na preview a zmazaný v `next dev` ostane v `preview/` ako nepoužitý — vyčistí ho tlačidlo na preview.

**Pozor lokálne:** `.env.local` (stiahnutý cez `vercel env pull`) obsahuje `VERCEL_ENV="production"`. Lokálny `next start` (nie `next dev`) by s prístupom k Blobu (`BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN` z `vercel env pull`, alebo token) písal do **produkčného** koreňa. Tieto dva riadky (`VERCEL`, `VERCEL_ENV`) z `.env.local` radšej zmaž, alebo lokálny `next start` spúšťaj bez prístupu k Blobu (`BLOB_STORE_ID` zakomentované, ako teraz → fotky idú do `public/uploads`). Lokálny OIDC token z `vercel env pull` po pár hodinách vyprší — pre `next dev` s Blobom ho treba stiahnuť znova.

## Nasadenie kódu
- **Poradie je dôležité: najprv migrácia (0001 + 0002), potom kód.** Nový kód číta stĺpce `fit`, `focal_x`, `focal_y`, `blur_data`; bez `0002` by verejné stránky ukázali len poznámku „databáza nedostupná". Opačne je to bezpečné: starý kód na produkcii nové stĺpce ignoruje.
- Nasadiť vetvu (zlúčenie → Vercel). Verejný web má zálohu: kým `works` neexistuje, číta staré tabuľky; po migrácii číta nové.
- Fotky z produkcie ostávajú na tých istých adresách (migrácia ich nekopíruje ani nemaže).

## Po nasadení
1. Prihlásiť sa **vlastným menom** na produkcii, zmeniť dočasné heslo.
2. Skontrolovať: `/sk/portfolio`, `/sk/portfolio/<id>`, `/sk/materialy`, `/sitemap.xml`, `/sk/portfolio/v10` → 308, `/dev/framing` → **404**.
3. Fáza 4b: v admine otvoriť dielo → „Ako sa fotka ukáže" → zmeniť ohnisko → na webe sa zmení výrez (hero, Vybrané práce, časová os, detail). Fotky nahraté na **dev** (predpona `dev/` v Blobe, dev databáza) sa na produkciu **nepresúvajú** — skutočné fotky sa nahrajú v produkčnom admine.
4. ✅ 2026-12-06: nový login funguje na produkcii (filip, matej) → starý spoločný login odstránený z kódu (vetva `odstranenie-stareho-loginu`). **Filip zmaže `ADMIN_PASSWORD` vo Verceli** (všetky prostredia) — môže hneď: aj kód, ktorý je teraz v produkcii, bez tejto premennej starý formulár skryje a starý login odmietne; nový login ju nepoužíva. Zmena premennej platí od najbližšieho nasadenia (napr. zlúčenie tejto vetvy).
5. Staré tabuľky (`products`, `portfolio_items`, `wood_products`, `orders`) ostávajú nedotknuté; zmažú sa až samostatnou migráciou po overení.
