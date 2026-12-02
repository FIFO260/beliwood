# Koncept redizajnu BELIWOOD (voľná ruka od Filipa, 2026-12-01)

Filip: „vôbec si sa neinšpiroval animáciami a prvkami z tých dvoch webov, máš voľnú ruku, môžeš pozmeniť celý web, kategórie atď."
Cieľ: **viditeľný prototyp** s prvkami a animáciami z Dieste a Vandany ešte pred dolaďovaním detailov. O farbách sa rozhodne až **pri porovnaní naživo** (stará vs. nová paleta prepínačom v prototype).

Platí ďalej: žiadny predaj ani zákazky, len pravdivé texty (zatiaľ neutrálne zástupné), 4 jazyky, obsah bez JS, animácie podľa profilu zariadenia + prepínač Motion, zástupné fotky `[čoskoro]`.

## Domovská stránka (scéna po scéne)

1. **Hero „BELI / WOOD"** (Dieste + Vandana)
   - Obrie písmená BELI vľavo hore a WOOD vpravo dole; pri načítaní sa skladajú **po písmenách** (Dieste).
   - Medzi nimi fotka, ktorá sa pri scrolle **rozpína na celú obrazovku** (pinned scroll, Dieste).
   - ~~Kurzor nad fotkou ju jemne „rozvíri" (WebGL displacement, Vandana „stir the water")~~ — **zrušené 2026-12-02 (Filip):** fotky ostávajú pod kurzorom nehybné. Ostalo len čiarové pozadie scény „Napíš mi." (nie je to fotka).
   - Dole malé popisky `[Slovensko]` `[Masívne drevo]` a `Scroll ↓` (Vandana).
2. **Úvodný odsek** cez celú šírku veľkým písmom, odhaľuje sa **po riadkoch** (Dieste).
3. **Pás druhov dreva (marquee)**: `Dub • Orech • Buk • Čerešňa • …` obrím písmom, beží pri scrolle, smer podľa smeru scrollu; klik → `/materialy` (Vandana).
4. **Vybrané práce `01 / 05`** (Vandana): pripnutá sekcia, jedno dielo na obrazovku — veľký názov vľavo (písmená sa pri hoveri prehadzujú), `[drevo] [rok]`, fotka vpravo s efektom vírenia; dole lišta všetkých diel s **progress linkou**; scrollom sa prepína ďalšie dielo.
5. **Časová os (ukážka)** → `/portfolio`: niekoľko rokov so zvislou linkou a putujúcou bodkou vo farbe diela (Dieste).
6. **O mne**: „Ahoj, som Filip." obrím písmom, ktoré prekrýva fotku (Vandana); krátky pravdivý text od Filipa (zatiaľ zástupný).
7. **Kontakt / päta**: „Napíš mi." obrie rozdelené písmo, e-mail s tlačidlom **Kopírovať**, jemný efekt na pozadí (Vandana „Let's connect"). Nie objednávka — len kontakt.

## Ostatné stránky
- **/portfolio**: celá **časová os podľa rokov** (Dieste) — linka v strede, roky, fotky striedavo vľavo/vpravo v rôznych veľkostiach, bodka putuje vo farbe diela, filtre kategórií hore. Nedokončené diela `[čoskoro]`.
- **/portfolio/[id]**: názov + `[drevo] [rok] [rozmery]`, veľké fotky pod sebou, prev/next s náhľadom.
- **/materialy**: mriežka veľkých vzoriek kresby, hover priblíženie; detail druhu.
- **/o-mne**, **/kontakt**: z scén 6 a 7.

## Kategórie (návrh zjednodušenia)
Dnes 12 technických kategórií dreva (`stoly`, `konferencny-stol`, `postele`, `kniznice`, `hodiny`, `doska-umyvadlo`, `forsty`, `monolity`, `hranoly`, `priecne-rezy`, `korene`, `atyp`) + `nábytok/doplnky/kuchyňa`. Pre portfólio stačia 4 zrozumiteľné:
- **Nábytok** (stoly, konferenčné stolíky, postele, knižnice, doska pod umývadlo)
- **Doplnky** (perá, hodiny, kuchynské doplnky)
- **Objekty** (monolity, priečne rezy, korene, atypy)
- **Materiál** (hranoly, dosky, forsty) → zobrazené na `/materialy`
Mapovanie starých hodnôt sa spraví pri migrácii vo fáze 4; vo fáze 3 len cez mapovaciu funkciu.

## Interakčné prvky
- Prepínač **Motion** ako guľôčka v kapsule (Vandana) + prepínač témy.
- Písmená v navigácii a názvoch diel sa pri hoveri prehadzujú (scramble), len myš + full profil.
- Fotky: clip-path odhalenie, paralaxa vo vnútri rámu.
- Plynulý scroll (Lenis) na počítači.

## Farby
Prototyp má **prepínač palety** (len pre Filipa, dočasný): pôvodná (`ink #0D1321`, `linen #FFEDDF`, `lime #C5D86D`, `rose #86615C`) vs. nová (čierna `#0C0A09` + tehlová `#A55F2D`). Filip vyberie po pozretí; nevybraná sa odstráni.

## Spätná väzba Filipa na prototyp (2026-12-01)
Screenshoty: `docs/ref/screenshots/prototyp-01-navbar-nepaci-sa.png`, `pinterest-01-japan-hero.png`, `pinterest-02-terra-hero.png` (lokálne, mimo gitu).

**Nepáči sa:** navigácia (tenká lišta s textovými odkazmi) a **hranatý dizajn** (rádius 0 všade).

**Chce úvodnú časť ako na Pinterest ukážkach:**
- **Obrovská fotka cez celú obrazovku** (full-bleed, aj pod navigáciou), tmavá, náladová.
- **Obrí text cez fotku** (napr. `BELIWOOD` / `MASÍV`), predmet z fotky môže **prekrývať písmená** (efekt hĺbky ako hora v „JAPAN" alebo dom v „TERRA"): fotka pozadia + text + **vyrezaný predmet** (PNG s priehľadným pozadím) navrchu.
- Druhé slovo môže byť **iným, ozdobným písmom** (ako „cotta" pri TERRA) — Filip to výslovne chce, takže je to zámerná výnimka z pravidla jedného písma (Impeccable to pri výslovnom zadaní povoľuje).
- **Navigácia ako TERRA:** zaoblené „pilulky" (pill) s odkazmi vľavo, logo v strede, vpravo odkaz/ikona; priehľadná nad fotkou.
- **Informačná karta na fotke** (sklo/rozmazané pozadie, zaoblené rohy) s údajmi o diele v zátvorkách `[Drevo] [Rok] [Rozmery] [Kategória]` + **body (hotspoty)** na fotke, ktoré ukazujú na detaily (kresba, spoj, hrana).
- Malé popisky po stranách (`— Masív`, `— Ručná práca`) a krátky text dole v dvoch stĺpcoch.
- **Zaoblené rohy** (tlačidlá ako pilulky, karty a fotky jemne zaoblené) namiesto hranatých.

**Prakticky k efektu prekrytia:** predmet na fotke treba vyrezať. Na iPhone stačí podržať prst na predmete vo Fotkách → „Kopírovať" / „Zdieľať" → vznikne PNG bez pozadia. V admine bude pri hero voliteľné pole „vyrezaný predmet (PNG)"; bez neho sa text zobrazí len cez fotku (bez prekrytia).

**Zachovať:** obsah a scény 2–7 z konceptu, Motion prepínač, 4 jazyky, žiadny predaj („Zobraziť prácu" namiesto „Watch tour"/„Objednať projekt").

## Animácie podľa Dieste (Filip, 2026-12-01) — zmerané v prehliadači
Filip chce na úvode a pri scrolle „čo najživšie a najplynulejšie" animácie ako eladiodieste.com. Pozorované (1440 px, Chrome, Lenis smooth scroll):

**Úvod pri otvorení (~2,5 s)**
1. Čierna obrazovka.
2. Uprostred sa objaví **malá fotka** (~25 % šírky) a plynule sa **rozpína na celú obrazovku**.
3. Súčasne sa skladá meno: písmená sa zjavia **natiahnuté do výšky a úzke** a „dosadnú" na normálny tvar (stagger po písmenách). Prvé slovo vľavo hore, druhé vpravo dole.
4. Cez stred sa natiahne tenká linka s navigáciou a **bodkou** pri aktívnej položke.

**Pri scrolle z úvodu**
- Prvé slovo odchádza **hore a doľava**, druhé **doprava** mimo obrazovku (text sa „schová do boku"), navigačná linka zmizne; fotka ostane, potom pod ňu príde odsek oddelený linkou.

**Časová os (Obras)**
- Tenká zvislá linka v strede; **malý štvorček (bodka) putuje po linke** podľa scrollu, časť linky nad ním je jasnejšia (progres).
- Aktuálny rok je **jasne biely**, nasledujúce sú **tlmené sivé**; prepínajú sa plynulo.
- Fotky sú v „schodíkovej" mozaike rôznych veľkostí, rohmi sa dotýkajú; ešte nedosiahnuté sú **tmavosivé plochy**, fotka sa do nich **odhalí zhora nadol** pri scrolle.
- Hover na fotke: ostatné fotky **stmavnú**, hovernutá sa jemne zmenší a **vedľa nej sa objaví názov** diela.

Pre BELIWOOD: BELI / WOOD sa skladá ako Dieste, misa (alebo fotka diela) sa z malého obdĺžnika rozpína na celú obrazovku; pri scrolle BELI odíde doľava hore, WOOD a „masív" doprava. Časová os v `/portfolio` a ukážka na domove podľa bodov vyššie. Všetko len v profile „full"; „lite"/„reduced" = jednoduché prelínanie, obsah viditeľný aj bez JS.
