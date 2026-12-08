// ============================================================
// lib/motion.ts — PROFIL POHYBU (koľko animácií si zariadenie zaslúži)
// ============================================================
// Jedno miesto, ktoré rozhoduje, aké animácie web spustí. Všetky
// komponenty sa pýtajú tohto profilu, nikto si to nerozhoduje sám.
//
// Tri profily:
//   "full"    — všetko: plynulý scroll, paralaxa, pripínanie, línie v kontakte (WebGL),
//               pripnuté (pinned) scény, skladanie písmen.
//   "lite"    — dotyk, malá obrazovka alebo slabý hardvér: krátke
//               odhalenia (fotky, riadky textu), ale BEZ plynulého
//               scrollu, paralaxy, WebGL a pripínania.
//   "reduced" — systém hlási „obmedziť pohyb" alebo návštevník vypol
//               Motion: len jemné prelínanie (≤ 200 ms), nič sa nehýbe.
//
// Ako sa profil určí (poradie je dôležité):
//   1. Návštevník vypol Motion (localStorage bw-motion = "off") → reduced.
//   2. Návštevník Motion výslovne zapol ("on") → jeho voľba má prednosť
//      pred systémovým nastavením, ale slabé zariadenie dostane aj tak
//      len "lite" (zapnutie nikdy nevynúti ťažké efekty na slabom HW).
//   3. Bez voľby: systém „prefers-reduced-motion" → reduced.
//   4. Inak: slabé zariadenie → lite, ostatné → full.
//   5. Po načítaní ešte krátke meranie FPS (~0,8 s, LEN vo viditeľnej
//      karte): ak prehliadač naozaj nestíha (< 30 snímok/s), full sa
//      zníži na lite.
//      OPRAVA 2026-12-01: pôvodne sa meralo aj v karte na pozadí
//      (prehliadač tam rAF brzdí na ~1 snímku/s) s prísnym prahom 45 a
//      výsledok „slabé" sa zapamätal na celú návštevu → na rýchlom Macu
//      vyšiel profil lite a pripnuté „Vybrané práce" sa nespustili.
//
// Profil sa zapisuje na <html data-motion="…">. CSS aj JS ho čítajú
// odtiaľ. Bez JavaScriptu atribút chýba → žiadne skryté počiatočné
// stavy, celý obsah je viditeľný (pravidlo: obsah funguje bez JS).
//
// Súkromie: voľba sa ukladá len v prehliadači návštevníka
// (localStorage, kľúč "bw-motion"), nie je to cookie a nič sa
// neposiela na server (popísané v /ochrana-udajov).
// ============================================================

export type MotionProfile = "full" | "lite" | "reduced";
export type MotionPref = "on" | "off" | null;

/** Kľúče v localStorage — rovnaké používa hlavičkový skript nižšie. */
export const MOTION_KEY = "bw-motion";
export const THEME_KEY = "bw-theme";

/**
 * TÉMY (Filip 2026-12-08). Poradie = poradie v prepínači.
 *  - "original" — Pôvodná (atrament + ľan + limetka), PREDVOLENÁ:
 *    platí aj bez atribútu data-theme (nová návšteva, vypnutý JS)
 *  - "dark"     — Tmavá (nočná + tehlová)
 *  - "light"    — Svetlá (papier)
 * Hodnoty "dark" a "light" boli v úložisku aj predtým (len po kliknutí
 * na prepínač) → kto si tému vybral, ostane pri nej.
 */
export const THEMES = ["original", "dark", "light"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "original";
/** Je reťazec platná téma? (úložisko môže obsahovať čokoľvek) */
export const isTheme = (v: unknown): v is Theme =>
  typeof v === "string" && (THEMES as readonly string[]).includes(v);
/** sessionStorage: úvod v hero (malá fotka → celý rám) už prebehol. */
export const INTRO_KEY = "bw-intro";
/** sessionStorage: výsledok merania FPS, aby sa nemeral na každej stránke. */
export const FPS_KEY = "bw-fps-lite";

/** Vstupy pre rozhodnutie (zistené v prehliadači). */
export interface MotionSignals {
  pref: MotionPref;
  osReduce: boolean; // prefers-reduced-motion: reduce
  weak: boolean; // dotyk / úzke okno / slabý HW / šetrenie dát / nízke FPS
}

/**
 * Čisté rozhodnutie z vstupov (bez prístupu k prehliadaču) —
 * dá sa ľahko otestovať a rovnakú logiku má hlavičkový skript.
 */
export function decideProfile({ pref, osReduce, weak }: MotionSignals): MotionProfile {
  if (pref === "off") return "reduced";
  if (pref !== "on" && osReduce) return "reduced";
  return weak ? "lite" : "full";
}

/**
 * Voľba návštevníka. Prednosť má parameter v adrese ?motion=off / on
 * (platí len pre toto načítanie, nikam sa neukladá) — hodí sa na
 * zdieľanie „pokojného" odkazu a na kontrolné snímky obrazovky bez
 * rozbehnutých animácií. Inak localStorage (v súkromnom režime môže
 * hodiť výnimku → null).
 */
export function readPref(): MotionPref {
  const q = new URLSearchParams(window.location.search).get("motion");
  if (q === "on" || q === "off") return q;
  try {
    const v = window.localStorage.getItem(MOTION_KEY);
    return v === "on" || v === "off" ? v : null;
  } catch {
    return null;
  }
}

export function writePref(pref: Exclude<MotionPref, null>) {
  try {
    window.localStorage.setItem(MOTION_KEY, pref);
  } catch {
    // úložisko nedostupné → voľba platí len do obnovenia stránky
  }
}

/** Prečo je zariadenie „slabé" — zoznam dôvodov (prázdny = nie je). */
export function weakReasons(): string[] {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  let lowFps = false;
  try {
    // "low" (od 2026-12-01; staré "1" z prísneho merania sa ignoruje)
    lowFps = window.sessionStorage.getItem(FPS_KEY) === "low";
  } catch {}
  const r: string[] = [];
  if (window.matchMedia("(pointer: coarse)").matches) r.push("dotyk (pointer: coarse)");
  if (window.innerWidth < 768) r.push(`úzke okno (${window.innerWidth} px < 768)`);
  if ((nav.hardwareConcurrency ?? 8) <= 4) r.push(`málo jadier (${nav.hardwareConcurrency})`);
  if ((nav.deviceMemory ?? 8) <= 4) r.push(`málo pamäte (${nav.deviceMemory} GB)`);
  if (nav.connection?.saveData === true) r.push("šetrenie dát");
  if (lowFps) r.push("nízke FPS pri meraní");
  return r;
}

/**
 * Je zariadenie „slabé"? Každý signál osobitne:
 *  - (pointer: coarse)     dotyk — bez myši nemá zmysel efekt pod kurzorom,
 *                          a mobilné GPU šetríme
 *  - šírka < 768 px        malé okno = jednoduchšie rozloženie scén
 *  - hardwareConcurrency   ≤ 4 jadrá
 *  - deviceMemory          ≤ 4 GB (len Chrome; inde undefined → ignorujeme)
 *  - saveData              návštevník si zapol šetrenie dát
 *  - sessionStorage FPS    predchádzajúce meranie vyšlo nízke
 */
export function detectWeak(): boolean {
  return weakReasons().length > 0;
}

/** Profil z aktuálneho stavu prehliadača. */
export function detectProfile(): MotionProfile {
  return decideProfile({
    pref: readPref(),
    osReduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    weak: detectWeak(),
  });
}

/** Aktuálny profil zapísaný na <html> (bez JS / na serveri → "reduced"). */
export function currentProfile(): MotionProfile {
  if (typeof document === "undefined") return "reduced";
  const v = document.documentElement.dataset.motion;
  return v === "full" || v === "lite" ? v : "reduced";
}

/**
 * Meranie FPS: počíta snímky cez requestAnimationFrame.
 *  - LEN keď je karta viditeľná a okno má fokus — na pozadí prehliadač
 *    rAF zámerne brzdí a meranie by klamalo,
 *  - prvých ~150 ms vynechá (štart stránky, načítanie písma),
 *  - prah 30 snímok/s (pod tým naozaj seká; 45 bolo príliš prísne).
 * Vráti { low, fps } alebo null, ak sa meranie nedalo spraviť férovo
 * (karta skrytá / stratila fokus) — vtedy sa nič nezapamätá.
 */
export function probeLowFps(durationMs = 800): Promise<{ low: boolean; fps: number } | null> {
  return new Promise((resolve) => {
    if (document.hidden || !document.hasFocus()) return resolve(null);
    let frames = 0;
    let t0 = 0;
    const warmup = performance.now() + 150;
    const tick = (t: number) => {
      if (document.hidden) return resolve(null); // karta medzitým skrytá
      if (t < warmup) return void requestAnimationFrame(tick);
      if (!t0) t0 = t;
      frames++;
      if (t - t0 < durationMs) requestAnimationFrame(tick);
      else {
        const fps = (frames * 1000) / (t - t0);
        resolve({ low: fps < 30, fps: Math.round(fps) });
      }
    };
    requestAnimationFrame(tick);
  });
}

/**
 * HLAVIČKOVÝ SKRIPT — beží v <head> synchrónne, ešte PRED prvým
 * vykreslením. Nastaví <html data-theme> a <html data-motion>, aby:
 *  - svetlá téma nezablikala najprv tmavou (FOUC),
 *  - animácie vedeli svoj profil hneď, nie až po načítaní Reactu.
 * Je to tá istá logika ako decideProfile + detectWeak, len ako
 * samostatný reťazec (inline skript nemôže importovať moduly).
 * POZOR pri úprave: zmeň obe miesta naraz.
 *
 * CSP: inline skript dnes povoľuje 'unsafe-inline'. Vo fáze 6 ho
 * nahradíme nonce alebo SHA-256 hashom (docs/plans/faza-2.md §10).
 */
/**
 * Vráti na <html> tému a profil pohybu, ak ich React zmazal (Filip
 * 2026-12-07). Prepnutie jazyka (/sk → /en) vykreslí koreňový layout
 * [lang] v prehliadači znova — React pri tom nastaví <html> len
 * atribúty zo servera a data-theme / data-motion z hlavičkového skriptu
 * zmiznú: animácie by stáli (profil „reduced") a uložená svetlá téma by
 * sa prepla na tmavú. Rovnaká logika ako HEAD_SCRIPT nižšie (téma
 * z úložiska, profil z detectProfile). data-intro sa nevracia — úvod
 * hero patrí len k prvej návšteve. Vráti true, ak sa profil zmenil.
 */
export function restoreHtmlAttributes(): boolean {
  const d = document.documentElement;
  if (!d.hasAttribute("data-theme")) {
    try {
      const t = window.localStorage.getItem(THEME_KEY);
      if (isTheme(t)) d.setAttribute("data-theme", t);
    } catch {}
  }
  if (!d.hasAttribute("data-motion")) {
    d.setAttribute("data-motion", detectProfile());
    return true;
  }
  return false;
}

export const HEAD_SCRIPT = `(function(){var d=document.documentElement;try{var t=localStorage.getItem("${THEME_KEY}");if(t==="original"||t==="light"||t==="dark")d.setAttribute("data-theme",t)}catch(e){}var p=null;try{p=localStorage.getItem("${MOTION_KEY}")}catch(e){}var q=new URLSearchParams(location.search).get("motion");if(q==="on"||q==="off")p=q;var m=window.matchMedia,n=navigator,f=false;try{f=sessionStorage.getItem("${FPS_KEY}")==="low"}catch(e){}var w=m("(pointer: coarse)").matches||innerWidth<768||(n.hardwareConcurrency||8)<=4||(n.deviceMemory||8)<=4||(n.connection&&n.connection.saveData===true)||f;var r=m("(prefers-reduced-motion: reduce)").matches;var pr=p==="off"||(p!=="on"&&r)?"reduced":w?"lite":"full";d.setAttribute("data-motion",pr);try{if(pr==="full"&&sessionStorage.getItem("${INTRO_KEY}")!=="1")d.setAttribute("data-intro","1")}catch(e){}})()`;
