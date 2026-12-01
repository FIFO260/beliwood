# Ukážkové fotky — zdroje (LEN na vývoj)

Výnimka z CLAUDE.md (Filip, 2026-12-01): kvalitné fotky s voľnou licenciou smú slúžiť **len na posúdenie dizajnu v `next dev`**.

- Súbory sú v `public/dev-ukazky/` — priečinok je v `.gitignore`, **nikdy sa necommitujú** a na Vercel (preview ani produkcia) sa nedostanú.
- Kód ich načíta len pri `NODE_ENV=development` (`lib/devSamples.ts`); v builde sú všade zástupné plochy `[čoskoro]`.
- Na webe majú štítok `[ukážka]`. Nie sú to Filipove práce.
- Vybrané sú detaily a textúry dreva, nie hotový nábytok, aby si ich nikto nepomýlil s Filipovou tvorbou.
- Zdroj: Wikimedia Commons (oficiálne API), **len licencie CC0 alebo Public domain**. Fotky so značkou „(Unsplash)“ sú zrkadlá z Unsplash z obdobia, keď Unsplash zverejňoval pod CC0.
- Suar: voľne licencovaná fotka sa nenašla → ostáva `[čoskoro]`.

Stiahnuté 2026-12-01 (náhľady Wikimedia v šírke 960–1920 px).

| Súbor | Použitie | Názov na Commons | Autor | Licencia | Zdroj |
|---|---|---|---|---|---|
| `hero-pen.jpg` | Hero (domov) | Ancient stump (Unsplash).jpg | Gabriel Jimenez gabrielj_photography | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Ancient_stump_(Unsplash).jpg) |
| `dielo-1-hoblik.jpg` | Vybrané práce | Shaving wood (Unsplash).jpg | fireskystudios.com asthetik | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Shaving_wood_(Unsplash).jpg) |
| `dielo-2-dielna.jpg` | Vybrané práce | Werkstatt eines Schiffszimmerers im Altonaer Museum IMG 5128 edit.jpg | Christoph Braun | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Werkstatt_eines_Schiffszimmerers_im_Altonaer_Museum_IMG_5128_edit.jpg) |
| `dielo-3-celo.jpg` | Vybrané práce | Wood (Unsplash).jpg | kindfolk kindfolk | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Wood_(Unsplash).jpg) |
| `dielo-4-hrca.png` | Vybrané práce | Burl samorost IMG 0736.png | NovýúčetPronovéÚčely | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Burl_samorost_IMG_0736.png) |
| `dielo-5-dosky.jpg` | Vybrané práce | Stacked wood planks (Unsplash).jpg | Alex Jones alexjones | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Stacked_wood_planks_(Unsplash).jpg) |
| `os-1-cela.jpg` | Časová os | Pär Pärsson 2015-05-01 (Unsplash).jpg | Pär Pärsson godofadvertising | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:P%C3%A4r_P%C3%A4rsson_2015-05-01_(Unsplash).jpg) |
| `os-2-dielna.jpg` | Časová os | Woodworking workshop (Unsplash).jpg | s w wengenroad | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Woodworking_workshop_(Unsplash).jpg) |
| `os-3-dosky.jpg` | Časová os | RearanĝitajPlanktabuloj.jpg | Keith Misner | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Rearan%C4%9DitajPlanktabuloj.jpg) |
| `os-4-rez.jpg` | Časová os | Douglas fir trunk cross-section at Lakeway Learning Center in Gillette, Wyoming.jpg | Mr. Satterly | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Douglas_fir_trunk_cross-section_at_Lakeway_Learning_Center_in_Gillette,_Wyoming.jpg) |
| `os-5-polena.jpg` | Časová os | Log pile in close-up (Unsplash).jpg | Sven Scheuermeier sveninho | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Log_pile_in_close-up_(Unsplash).jpg) |
| `os-6-drevo.jpg` | Časová os | Dark brown firewood texture (Unsplash kFxWDfj0pD8).jpg | Alex Jones alexjones | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Dark_brown_firewood_texture_(Unsplash_kFxWDfj0pD8).jpg) |
| `dub.jpg` | Materiály (vzorka) — Dub (dýha) | Oak veneer 04 diff 8k (JPG).jpg | Rico Cilliers (Processing) Charlotte Baglioni (Scanning) Dimitrios Savva Jenelle van Heerden (Scanning) Amal Kumar Rob T | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Oak_veneer_04_diff_8k_(JPG).jpg) |
| `orech.jpg` | Materiály (vzorka) — Orech (dýha, údený) | Smoked walnut veneer diff 8k (JPG).jpg | Rico Cilliers (Processing) Charlotte Baglioni (Scanning) Dimitrios Savva Jenelle van Heerden (Scanning) Amal Kumar Rob T | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Smoked_walnut_veneer_diff_8k_(JPG).jpg) |
| `buk.jpg` | Materiály (vzorka) — Buk (priečny rez) | Fagus sylvatica crosssection.jpg | No machine-readable author provided. Lumbar~commonswiki assumed (based on copyright claims). | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Fagus_sylvatica_crosssection.jpg) |
| `ceresna.jpg` | Materiály (vzorka) — Čerešňa (dýha) | Cherry veneer diff 8k (JPG).jpg | Rico Cilliers (Processing) Charlotte Baglioni (Scanning) Dimitrios Savva Jenelle van Heerden (Scanning) Amal Kumar Rob T | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Cherry_veneer_diff_8k_(JPG).jpg) |
| `oliva.jpg` | Materiály (vzorka) — Oliva | Olive-wood-364426.jpg | Stefan Schweihofer (stux) | CC0 ([text](http://creativecommons.org/publicdomain/zero/1.0/deed.en)) | [Commons](https://commons.wikimedia.org/wiki/File:Olive-wood-364426.jpg) |
| `dub-bahenny.jpg` | Materiály (vzorka) — Dub bahenný (surový, v teréne) | Bog-wood Eglinton.JPG | Rosser1954  Roger Griffith | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Bog-wood_Eglinton.JPG) |
| `brest.jpg` | Materiály (vzorka) — Brest (vzorka Ulmus minor) | Collection de bois de la Xylothèque du Cirad. Bois de la Collection de référence. Ulmus minor Mill. - btv1b10114080x.jpg | Centre de coopération internationale en recherche agronomique pour le développement (France). Programme Bois. Producteur | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Collection_de_bois_de_la_Xyloth%C3%A8que_du_Cirad._Bois_de_la_Collection_de_r%C3%A9f%C3%A9rence._Ulmus_minor_Mill._-_btv1b10114080x.jpg) |
