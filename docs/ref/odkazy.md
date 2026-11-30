# Inšpirácia pre BELIWOOD (odkazy + poznámky Filipa)

Zdroj pre `DESIGN.md` (Impeccable) vo fáze 2. Berieme **princípy**, nekopírujeme dizajn, texty ani fotky.

## 1. https://www.eladiodieste.com/
Filip: páči sa mu **paleta čierna + tehlová**, **animácie** a **rozloženie stránky**.
- Čierne pozadie, minimálne menu (Obra, Vida, Carrera), jazykové prepnutie.
- Hero poskladaný z viacerých vrstiev obrázkov (segmenty), pravdepodobne paralaxa/postupné skladanie.
- Zoznam diel ako časová os podľa rokov s fotkou; nedokončené diela označené „Próximamente".
- Veľké citáty, čiernobiele fotky, málo textu.

## 2. https://vandanar.design/
Filip: páči sa mu **abstraktnosť**, animácie a rozloženie.
- Interaktívny hero: kurzor „premiešava" atrament, klik pridá kvapku (reaktívne médium).
- Ovládače pre návštevníka: **Animations** zap/vyp, **Dark mode**, **Motion**.
- Číslovaný výber prác (01 / 05) s filtrom kategórií; hover efekt skreslenia nad fotkou.
- Svetlé „papierové" pozadie (`#E9E9E6`), veľa prázdneho priestoru.

## Zámer
Spojiť oboje: tmavý/tehlový tón a vrstvené diela (Dieste) s abstraktnou, hravou interakciou a používateľským ovládaním animácií (Vandana).

> Pozn.: Analýza vznikla z textu stránok. Presné farby, animácie a rozostupy treba doplniť zo screenshotov v tomto priečinku.

## Zistené priamo zo stránok (2026-11-30, prehliadač, desktop 1440 px)

Hodnoty sú zmerané z počítaných štýlov; slúžia ako podklad pre otázky vo fáze 2, nie na kopírovanie.

### eladiodieste.com
- **Farby:** pozadie čisto čierne `#000000`; text teplá krémová `#F1ECE8`; sekundárna krémová `#EADFD2`; **tehlový akcent `#A55F2D`**; jemné biele linky ~10–20 % priehľadnosti.
- **Typografia:** jeden grotesk (font je skrytý za `next/font`), váhy 400 a 500. Obrie nadpisy (~123 px, riadkovanie 1.0, **záporný letter-spacing −5 %**), text ~20 px s riadkovaním ~1.55. Žiadne verzálky v texte, malé popisky v hranatých zátvorkách `[Bio]`.
- **Rozloženie:** hero s menom rozdeleným na dve časti cez celú šírku, medzi nimi fotka; dlhý text cez celú šírku; tri fotky vedľa seba s popiskami autora fotky; **časová os diel**: zvislá linka v strede, roky na linke, fotky striedavo vľavo/vpravo v rôznych veľkostiach; nedokončené diela „(Próximamente)".
- **Animácie:** písmená mena sa skladajú po jednom, fotka v hero sa rozpína pri scrolle; text sa odhaľuje po riadkoch; na časovej osi sa pri scrolle posúva bodka po linke a zvýrazňuje aktuálny rok.

### vandanar.design
- **Farby:** svetlé „papierové" pozadie `#E9E9E6` (druhé `#DFDFDA`), atrament `#111111`, text `#2A2A27`, tlmený `#5C5C56`, linky `rgba(17,17,17,.2)`.
- **Typografia:** **Uncut Sans** (400/500/600), nadpisy veľkými písmenami, display `clamp(52px, 6.6vw, 104px)`, mega `clamp(72px, 16vw, 280px)`, letter-spacing −2 %; popisky 12 px verzálkami s riedkym rozostupom.
- **Rozloženie:** obrí dvojriadkový nadpis posunutý (prvý riadok vľavo, druhý vpravo); veľký centrovaný odsek verzálkami; „Selected work 01 / 05" so zoznamom prác dole s progress linkou; pohyblivý pás textu (marquee) s bodkami; „O mne" s nadpisom prekrývajúcim fotku.
- **Animácie:** WebGL „atrament" reaguje na kurzor (4 canvasy), písmená sa pri hoveri prehadzujú, **prepínač MOTION v menu** a prepínač tmavého režimu, plynulý scroll (Lenis), fotka „sa vyvoláva" pri pohybe myši.

### Spoločné / čo z toho môže BELIWOOD použiť (na rozhodnutie s Filipom)
- Čierne pozadie + krémový text + tehlový akcent (Dieste) ↔ svetlé papierové pozadie (Vandana) → otázka: tmavý, svetlý, alebo oboje (prepínač)?
- Jeden výrazný grotesk s veľkými nadpismi a záporným rozostupom; verzálky áno/nie.
- Časová os diel podľa rokov (Dieste) vs. číslovaný zoznam „01 / 05" (Vandana) pre portfólio.
- Interaktívny hero reagujúci na kurzor (atrament → napr. drevená kresba/piliny) + viditeľný prepínač animácií.

## Filipove preferencie (2026-11-30)
- Páči sa mu **hnedá z Dieste fotiek** (tehla v teplom svetle) a chce, aby **farba webu vychádzala z fotiek**.
- Web má byť **z veľkej časti tvorený fotkami**, ako stránka tehlovej budovy (Dieste).
- Vie, že výsledok závisí od farebne zladených fotiek → potrebuje návod na fotenie a jednotnú úpravu.

## Screenshoty (lokálne, mimo gitu)
`docs/ref/screenshots/` — 15 screenshotov od Filipa (2026-11-30): `vandana-01…07` (hero, intro, práce, marquee, o mne, kontakt) a `dieste-00…07` (celá stránka, text, tri fotky, časová os 1947–1983, bio). Priečinok je v `.gitignore`, lebo obsahuje cudzie fotky a tváre a repozitár je verejný. Claude Code ich vie čítať lokálne.
