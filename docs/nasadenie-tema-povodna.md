# Nasadenie: téma Pôvodná + hero podľa témy — postup pre produkciu

Vetva `tema-povodna` (plán `docs/plans/2026-12-08-tema-povodna.md`). Na dev vetve (odtlačok `311bd0b757`) je všetko hotové a overené. Na produkcii (odtlačok **`0331b4f6b1`**) kroky robí **Filip**; Claude nič na produkcii nespúšťa.

## Čo sa mení v databáze
- Migrácia `drizzle/0003_photo_cutout.sql`:
  - **len pridáva** stĺpce `cutout_url`, `cutout_x`, `cutout_y`, `cutout_scale` do `work_photos`;
  - skopíruje výrez z `works.cutout_*` na **hlavnú fotku** toho diela (`sort_order = 0`).
- `works.cutout_*` sa **nemaže**. Ostáva ako záloha a zmaže sa neskôr samostatnou migráciou.
- Opakované spustenie nič nepokazí: kopíruje sa len tam, kde fotka výrez ešte nemá.
- Nastavenia Domov (`homepage_settings.content`) dostanú nové pole `heroPhotos` až pri prvom uložení v admine. Dovtedy web aj admin doplnia prázdne hodnoty, takže hero vyzerá ako doteraz.

**Poradie je dôležité: najprv migrácia, potom kód.**
- Nový kód číta `work_photos.cutout_*`. Bez `0003` by verejné stránky ukázali „databáza nedostupná".
- Opačne je to bezpečné: starý kód číta `works.cutout_*`, ktoré ostávajú.

## Kontrolný zoznam

### 1. Záloha produkcie
- [ ] `pg_dump "<produkčná adresa z Neon>" -Fc -f beliwood-prod-YYYY-MM-DD.dump`
- [ ] Zálohu ulož mimo repozitára (zašifrovanú, s dátumom vymazania).
- [ ] Over, že súbor nie je prázdny (`pg_restore -l beliwood-prod-….dump | head`).

### 2. Migrácia 0003 na produkcii
- [ ] Dočasne nasmeruj `.env.local` na produkciu.
- [ ] `npm run db:which` → odtlačok musí byť **`0331b4f6b1`**.
- [ ] `npm run db:migrate` → aplikuje len `0003_photo_cutout`. 0000–0002 sú už aplikované.
- [ ] Kontrola (len čítanie), napr. v Neon SQL editore:
  ```sql
  select w.id, w.cutout_url is not null as dielo_ma_vyrez,
         p.id as hlavna_fotka, p.cutout_url is not null as fotka_ma_vyrez
  from works w left join work_photos p on p.work_id = w.id and p.sort_order = 0
  where w.cutout_url is not null;
  ```
  Každý riadok má mať `fotka_ma_vyrez = true`.
- [ ] Vráť `.env.local` na dev vetvu a over `npm run db:which` → `311bd0b757`.

### 3. Zlúčenie a push (Filip)
- [ ] `git checkout main && git merge tema-povodna`
- [ ] `git push origin main`. Vercel nasadí produkciu.
- [ ] Voliteľne vopred: push vetvy → preview (beží na dev DB) → prejsť web aj admin.
- [ ] Po nasadení: `npm run test:robot:prod` (lokálny produkčný build) podľa `robot/README.md`.

### 4. Kontrola po nasadení (verejný web)
- [ ] Nové okno (alebo anonymné): `/sk` je v **Pôvodnej** téme (atrament, logo ľan + limetka, v pilulke vybraná „Pôvodná").
- [ ] Prepni na Tmavú a Svetlú: farby, logo v letokruhoch aj v hlavičke sa zmenia bez obnovenia stránky. Po obnovení voľba ostane.
- [ ] Mobil (390 px): menu cez celú obrazovku, pilulka tém cez celú šírku.
- [ ] Ikona v karte prehliadača je atramentová s ľanovým + limetkovým logom. Prehliadač môže mať starú ikonu v cache; obnov ju cez Ctrl/Cmd + Shift + R.

### 5. Fotka na lúke + výrez (produkčný admin)
Fotky nahraté na dev sa na produkciu **nepresúvajú**. Súbory sú v `docs/ref/screenshots/hero/` (nie sú v gite).
- [ ] Admin → Diela → **#1 Drevené guličkové pero Roller** → Fotky → nahraj `hero-pero-luka.jpg` (2400 × 1610). Nenastavuj ju ako hlavnú.
- [ ] Sekcia „Výrez pre hlavnú stránku" → vyber novú fotku (náhľad) → **Nahrať výrez** → `hero-pero-luka-vyrez.png`. Rovnaké plátno, takže sa sám umiestni na 50 / 50 / 100 %.
- [ ] Skontroluj, že **hlavná fotka** (pero na stole) má výrez. Bodka pri náhľade ho označuje; skopírovala ho migrácia. Ak výrez chýba: vyber hlavnú fotku → nahraj `hero-pero-stol-vyrez.png`.

### 5b. Fotka v izbe pre Svetlú (Svetlá téma)
Súbory v `docs/ref/screenshots/hero/` (nie sú v gite): `hero-pero-izba.jpg` + `hero-pero-izba-vyrez.png` (2400 × 1610, rovnaké plátno).
- [ ] Admin → Diela → **#1 Drevené guličkové pero Roller** → Fotky → nahraj `hero-pero-izba.jpg` (nenastavuj ju ako hlavnú).
- [ ] „Výrez pre hlavnú stránku" → vyber túto fotku → **Nahrať výrez** → `hero-pero-izba-vyrez.png` (sám sa umiestni na 50 / 50 / 100 %).
- [ ] Dielo #1 musí mať teraz **tri nové fotky** (stôl, lúka, izba), každú s bodkou výrezu.

### 6. Domov → hero podľa témy
- [ ] Admin → Domov → „Fotka v úvode podľa témy webu":
  - **Téma Pôvodná** = pero na lúke
  - **Téma Tmavá** = pero na stole (alebo „Predvolené", ak je hero dielo #1)
  - **Téma Svetlá** = **pero v izbe** (svetlá fotka)
- [ ] **Uložiť.**
- [ ] Na webe: Pôvodná ukazuje lúku, Tmavá stôl, Svetlá izbu. Výrez pera prekrýva spodok písmen BELIWOOD vo všetkých troch.
- [ ] **Svetlá = svetlý hero:** tmavý text (BELIWOOD, „masív", `[Slovensko]`, karta, spodný panel, hlavička aj logotyp) na svetlom skle, fotka nie je stmavená. Tmavá a Pôvodná ostávajú svetlý text na tmavom skle.
- [ ] Pozor: svetlý vzhľad sa zapne **len keď je pre Svetlú zvolená fotka**. Bez voľby by Svetlá ukázala tmavú fotku stola a tmavý text by sa nedal čítať — preto vtedy ostane svetlý text. Pre Svetlú vyber vždy svetlú fotku.

### 7. Neskôr (samostatne, po overení produkcie)
- [ ] Migrácia, ktorá zmaže `works.cutout_url/x/y/scale`, spolu s endpointom `app/api/admin/works/[id]/cutout/route.ts` (vracia 410).
  - Predtým `scripts/prod-file-audit.ts`: súbory zo `works.cutout_url` musia byť zároveň na fotke (`work_photos.cutout_url`), inak by sa po zmazaní stĺpca stali „nepoužitými".

## Návrat (ak treba)
- **Kód:** vrátiť nasadenie vo Verceli (Deployments → predchádzajúce → Promote). Starý kód s migrovanou DB funguje, lebo `works.cutout_*` ostali.
- **Databáza:** stĺpce z `0003` netreba mazať, starý kód ich ignoruje. Obnova zo zálohy len pri vážnom probléme (`pg_restore`).
