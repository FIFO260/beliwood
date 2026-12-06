# Nasadenie fázy 4 (+ 4b rámovanie fotiek) na produkciu — postup

Pravidlo (Filip 2026-12-02): databáza sa mení **najprv na dev vetve** (hotové), na produkciu až pri nasadení, **po čerstvej zálohe**. Nič z toho nespúšťa Claude — kroky robí Filip.

## Pred nasadením
1. Overiť na dev vetve: prihlásenie, nahrávanie fotiek, výrez, verejné stránky (hotovo / ide sa overiť v prehliadači).
2. Čerstvá záloha **produkcie** (zašifrovaná, s dátumom vymazania, mimo repozitára):
   `pg_dump "<produkčná adresa z Neon>" -Fc -f beliwood-prod-YYYY-MM-DD.dump`
3. Vo Verceli skontrolovať premenné (názvy v `.env.example`): `DATABASE_URL` produkcie, `BLOB_READ_WRITE_TOKEN`, `ADMIN_PASSWORD` (zatiaľ ostáva). Preview nasadenia **nesmú** mieriť na produkčnú databázu, ak sa majú testovať migrácie.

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

## Nasadenie kódu
- **Poradie je dôležité: najprv migrácia (0001 + 0002), potom kód.** Nový kód číta stĺpce `fit`, `focal_x`, `focal_y`, `blur_data`; bez `0002` by verejné stránky ukázali len poznámku „databáza nedostupná". Opačne je to bezpečné: starý kód na produkcii nové stĺpce ignoruje.
- Nasadiť vetvu (zlúčenie → Vercel). Verejný web má zálohu: kým `works` neexistuje, číta staré tabuľky; po migrácii číta nové.
- Fotky z produkcie ostávajú na tých istých adresách (migrácia ich nekopíruje ani nemaže).

## Po nasadení
1. Prihlásiť sa **vlastným menom** na produkcii, zmeniť dočasné heslo.
2. Skontrolovať: `/sk/portfolio`, `/sk/portfolio/<id>`, `/sk/materialy`, `/sitemap.xml`, `/sk/portfolio/v10` → 308, `/dev/framing` → **404**.
3. Fáza 4b: v admine otvoriť dielo → „Ako sa fotka ukáže" → zmeniť ohnisko → na webe sa zmení výrez (hero, Vybrané práce, časová os, detail). Fotky nahraté na **dev** (predpona `dev/` v Blobe, dev databáza) sa na produkciu **nepresúvajú** — skutočné fotky sa nahrajú v produkčnom admine.
4. **Až potom** Filip napíše „nový login funguje na produkcii" → odstránim starý spoločný login z kódu a **Filip zmaže `ADMIN_PASSWORD` vo Verceli** (ja ho zmazať nemôžem).
5. Staré tabuľky (`products`, `portfolio_items`, `wood_products`, `orders`) ostávajú nedotknuté; zmažú sa až samostatnou migráciou po overení.
