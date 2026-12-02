# Nasadenie fázy 4 na produkciu — postup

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
npm run db:migrate             # spustí 0001_admin (len pridáva tabuľky)
npm run db:migrate-works       # skúšobný beh presunu starých dát (pozri riadky ✂ nižšie)
npm run db:migrate-works -- --yes
npm run db:clean-sales         # poistka: nájde predajné vety, ktoré v texte ostali
npm run admin:user             # účet pre Filipa a pre Mateja (dočasné heslo)
```

**Predajné vety v starých textoch** (web nič nepredáva ani neponúka — CLAUDE.md, SPEC §14): `db:migrate-works` pri kopírovaní popisov **zahodí vety s predajnou frázou** (dodať, objednať, cena, skladom, na mieru, na objednávku, zákazka, predaj, kúpiť, ponúkať, poštovné, doprava, €…; zoznam v `lib/salesPhrases.ts`) a vypíše ich v časti **ODSTRÁNENÉ PREDAJNÉ VETY** — v skúšobnom behu aj pri zápise. Známy prípad: pero #1, veta „Možnosť dodať s kvalitnou náplňou značky Schmidt." Skontroluj výpis pred `--yes`. `db:clean-sales` je rovnaká kontrola nad už uloženými textami (skúšobný beh bez `--yes`; po migrácii má hlásiť „Žiadne predajné vety"). Filter nehľadá význam, len frázy — texty, ktoré Matej píše v admine, treba čítať očami.
Potom vrátiť `.env.local` na dev vetvu.

## Nasadenie kódu
- Nasadiť vetvu (zlúčenie → Vercel). Verejný web má zálohu: kým `works` neexistuje, číta staré tabuľky; po migrácii číta nové.
- Fotky z produkcie ostávajú na tých istých adresách (migrácia ich nekopíruje ani nemaže).

## Po nasadení
1. Prihlásiť sa **vlastným menom** na produkcii, zmeniť dočasné heslo.
2. Skontrolovať: `/sk/portfolio`, `/sk/portfolio/<id>`, `/sk/materialy`, `/sitemap.xml`, `/sk/portfolio/v10` → 308.
3. **Až potom** Filip napíše „nový login funguje na produkcii" → odstránim starý spoločný login z kódu a **Filip zmaže `ADMIN_PASSWORD` vo Verceli** (ja ho zmazať nemôžem).
4. Staré tabuľky (`products`, `portfolio_items`, `wood_products`, `orders`) ostávajú nedotknuté; zmažú sa až samostatnou migráciou po overení.
