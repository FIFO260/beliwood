"use client";

// ============================================================
// components/home/HomeHero.tsx — scéna 1: fotka cez celú obrazovku
// ============================================================
// Podľa Filipovej spätnej väzby (docs/ref/koncept-redizajn.md →
// „Spätná väzba Filipa na prototyp", Pinterest ukážky JAPAN a TERRA).
//
// VRSTVY (zdola nahor) v jemne zaoblenom ráme cez celú obrazovku:
//   1. fotka diela (nehybná pod kurzorom — vírenie Filip zrušil 2026-12-02)
//   2. stmavenie (rovná tmavá vrstva → text je čitateľný na každej fotke)
//   3. obrie „BELIWOOD" cez celú šírku (skladá sa po písmenách)
//   4. VYREZANÝ PREDMET (PNG bez pozadia) — prekryje písmená = efekt
//      hĺbky ako hora v JAPAN alebo dom v TERRA. Voliteľné: bez neho
//      je text len cez fotku.
//   5. ozdobné slovo „masív" písmom Ephesis (ako „cotta" v TERRA),
//      „napíše sa" zľava doprava
//   6. sklenená karta s údajmi o diele v zátvorkách
// Okolo: [Slovensko], krátky text v dvoch stĺpcoch, „Scroll".
// (Popisky „— Masív…" a body na fotke Filip 2026-12-01 zrušil.)
//
// Navigácia je priehľadná NAD touto fotkou (components/Navbar.tsx).
//
// Profil pohybu:
//   full    — skladanie písmen, písanie slova, jemná paralaxa pri
//             scrolle
//   lite    — skladanie a písanie (kratšie), bez paralaxy a vírenia
//   reduced — všetko hneď na mieste
// Bez JS: statické rozloženie, všetko viditeľné (CSS poistky).
// ============================================================

import { useEffect, useRef } from "react";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import GlassCard from "@/components/ui/GlassCard";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, ScrollTrigger, setupGsap } from "@/components/fx/gsap";
import { INTRO_KEY } from "@/lib/motion";
import { computeSplit, cutoutBox } from "@/lib/heroSplit";
import type { HeroVariant, HomeWork } from "@/lib/homeData";

interface HeroT {
  heroScript: string;
  heroText1: string;
  heroText2: string;
  heroScroll: string;
  heroPlace: string;
  heroPhotoAlt: string;
  cardTitle: string;
  cardWood: string;
  cardYear: string;
  cardSize: string;
  cardCategory: string;
  heroView: string;
  sample: string;
}

/**
 * `sizes` pre fotku hero (Filip 2026-12-07). Rám je celá obrazovka a fotka
 * ho VYPĹŇA (object-cover). Keď je okno užšie ako pomer strán fotky (telefón
 * na výšku, ale aj úzke okno), fotka sa kreslí podľa VÝŠKY: šírka ≈ výška
 * okna × pomer. Pôvodné „100vw" pýtalo len šírku okna → telefón stiahol
 * ~3× menšiu verziu (390 px okno, fotka 4:3 sa kreslí ~1 120 px široká).
 *
 * Podmienka (max-aspect-ratio: šírka/výška fotky) = okno je „užšie" ako
 * fotka → `<pomer × 100>vh`; inak 100vw. Mediálna podmienka namiesto
 * max() v `sizes`, lebo ju podporujú všetky prehliadače. vh namiesto svh:
 * jednotky v `sizes` sa majú držať jednoduché; rozdiel pár % nevadí.
 */
function heroSizes(photo: { width: number; height: number } | null | undefined): string {
  if (!photo?.width || !photo.height) return "100vw";
  const vh = Math.ceil((photo.width / photo.height) * 100);
  return `(max-aspect-ratio: ${photo.width}/${photo.height}) ${vh}vh, 100vw`;
}

/**
 * Poloha výrezu z admina v ráme hero. Poloha a veľkosť sú v % FOTKY, nie
 * rámu. Rám fotku orezáva (object-cover), preto polohu prepočítame
 * rovnako ako prehliadač: zobrazená fotka má šírku Dw = max(šírka rámu,
 * výška rámu × pomer strán), je vo vnútri rámu umiestnená podľa ohniska
 * (predvolene stred) a výrez sa meria od jej okrajov.
 * cqw / cqh = 1 % šírky / výšky rámu (rám je „container").
 */
function cutoutStyle(work: HomeWork): React.CSSProperties | null {
  if (!work.cutoutPos || !work.photoSize) return null;
  const ar = work.photoSize.width / work.photoSize.height;
  const dw = `max(100cqw, calc(100cqh * ${ar}))`;
  const dh = `calc(${dw} / ${ar})`;
  // ohnisko fotky (object-position): prebytok fotky sa orezáva
  // v pomere fx : (1 − fx); pri strede (50 %) je to staré „/ 2"
  const fx = (work.frames[0]?.focalX ?? 50) / 100;
  const fy = (work.frames[0]?.focalY ?? 50) / 100;
  return {
    left: `calc((100cqw - ${dw}) * ${fx} + ${dw} * ${work.cutoutPos.x / 100})`,
    top: `calc((100cqh - ${dh}) * ${fy} + ${dh} * ${work.cutoutPos.y / 100})`,
    width: `calc(${dw} * ${work.cutoutPos.scale / 100})`,
    // stred výrezu = (left, top); `translate`, nie `transform` (pozri nižšie)
    translate: "-50% -50%",
  };
}

/**
 * Tmavé sklo pod malým textom nad fotkou — rovnaké ako sklenená karta
 * (components/ui/GlassCard): tmavá vrstva + rozmazanie + jemný okraj.
 * Rozmazanie zjednotí pestré pozadie (tráva, obloha), tmavá vrstva
 * zníži jas → svetlý text má kontrast ≥ 4,5 : 1 na akejkoľvek fotke.
 */
const HERO_GLASS = "border border-on-photo/15 bg-glass backdrop-blur-md";

/**
 * Šetrenie dát: pomalé pripojenie alebo zapnuté „Šetrič dát" (Save-Data)
 * → fotky ostatných tém sa NEnačítajú vopred, len pri prepnutí témy
 * (Filip 2026-12-08). navigator.connection nemajú všetky prehliadače
 * (Safari, Firefox) → vtedy načítať vopred.
 */
function saveData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return false;
  return c.saveData === true || ["slow-2g", "2g", "3g"].includes(c.effectiveType ?? "");
}

export default function HomeHero({
  t,
  variants,
  soonLabel,
  nextId,
  lang,
}: {
  t: HeroT;
  /** podoby hero podľa témy (lib/homeData.ts → HeroVariant); prvá =
   *  Pôvodná (predvolená téma) */
  variants: HeroVariant[];
  soonLabel: string;
  nextId: string;
  lang: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const { profile } = useMotion();

  // Riadky karty. Pri zástupnom diele ukážeme všetky (aby bolo vidieť
  // vzhľad) s [čoskoro]; pri skutočnom len vyplnené údaje.
  const cardRows = (work: HomeWork) => {
    const rows: [string, string | number | null][] = [
      [t.cardWood, work.wood],
      [t.cardYear, work.year],
      [t.cardSize, work.dimensions],
      [t.cardCategory, work.category],
    ];
    return work.id === null ? rows : rows.filter(([, v]) => v !== null);
  };

  // ── Fotky OSTATNÝCH tém vopred (Filip 2026-12-08) ────────────────
  // Všetky fotky hero sú loading="lazy": skrytá (display: none) sa
  // nestiahne, viditeľná áno. Aby prepnutie témy ukázalo fotku hneď,
  // po načítaní stránky — keď prehliadač nemá čo robiť (idle) — prepneme
  // skrytým fotkám (aj výrezom) loading na "eager" → stiahnu sa v pozadí.
  // Pri šetrení dát (saveData) nie: stiahnu sa až po prepnutí témy.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || variants.length < 2 || saveData()) return;
    // requestIdleCallback nemá Safari → náhrada setTimeout
    let idleId = 0;
    let timerId = 0;
    const run = () => {
      root.querySelectorAll<HTMLImageElement>('[data-hero-for] img[loading="lazy"]').forEach((img) => {
        img.loading = "eager";
      });
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(run, { timeout: 4000 });
      else timerId = window.setTimeout(run, 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idleId) window.cancelIdleCallback(idleId);
      window.clearTimeout(timerId);
    };
  }, [variants.length]);

  // ── TELEFÓN: názov rozdelený okolo výrezu (Filip 2026-12-09) ─────
  // Na 390 px prekrylo pero „I" a „W" („BEL  VOOD"). Zmeriame skutočný názov
  // a nepriehľadnú plochu výrezu vo výške názvu (variants[i].cutoutBands zo
  // servera) a podľa lib/heroSplit.ts:
  //   split — „BELI" vľavo od pera, „WOOD" vpravo, názov menší (CSS premenné
  //           na ráme, atribút data-hero-split na <section>),
  //   front — pero sa nezmestí do medzery / tvar nepoznáme → názov PRED perom
  //           (data-hero-front),
  //   none  — pero názov neprekrýva → bez zmeny.
  // Len pod 768 px; od 768 px sa všetko zruší (počítač ostáva ako bol).
  // Prepočet pri zmene veľkosti rámu, témy (iná fotka a výrez) a načítaní písma.
  useEffect(() => {
    const root = rootRef.current;
    const frame = root?.querySelector<HTMLElement>("[data-hero-photo]");
    const h1 = frame?.querySelector<HTMLElement>("h1");
    if (!root || !frame || !h1) return;
    const mq = window.matchMedia("(max-width: 767.98px)");
    // --text-hero se vyhodnotí už na :root (Tailwind), preto sa musí prepísať aj ono
    const vars = ["--hero-size", "--text-hero", "--split-left", "--split-gap", "--split-right"];
    const clear = () => {
      root.removeAttribute("data-hero-split");
      root.removeAttribute("data-hero-front");
      vars.forEach((v) => frame.style.removeProperty(v));
    };
    const measure = () => {
      clear();
      if (!mq.matches) return;
      // viditeľná podoba hero (iné témy majú display: none)
      const shown = [...root.querySelectorAll<HTMLElement>("[data-variant]")].find(
        (el) => getComputedStyle(el).display !== "none",
      );
      if (!shown) return; // žiadny výrez → nič neprekrýva názov
      const v = variants[Number(shown.dataset.variant)];
      if (!v?.work.cutout) return;
      const halves = h1.querySelectorAll<HTMLElement>("[data-half]");
      if (halves.length !== 2) return;
      const frameW = frame.clientWidth;
      const frameH = frame.clientHeight;
      const photo = v.work.photoSize;
      const bands = v.cutoutBands;
      // tvar výrezu (alebo veľkosť fotky) nepoznáme → bezpečný záložný režim
      if (!bands || !photo) {
        root.setAttribute("data-hero-front", "");
        return;
      }
      const res = computeSplit({
        frameW,
        baseSize: parseFloat(getComputedStyle(h1).fontSize),
        beliW: halves[0].offsetWidth,
        woodW: halves[1].offsetWidth,
        titleTop: h1.offsetTop,
        titleHeight: h1.offsetHeight,
        box: cutoutBox({
          frameW,
          frameH,
          photoAspect: photo.width / photo.height,
          fx: (v.work.frames[0]?.focalX ?? 50) / 100,
          fy: (v.work.frames[0]?.focalY ?? 50) / 100,
          pos: v.work.cutoutPos,
          bandsAspect: bands.aspect,
        }),
        bands,
      });
      if (res.mode === "front") root.setAttribute("data-hero-front", "");
      if (res.mode === "split") {
        root.setAttribute("data-hero-split", "");
        frame.style.setProperty("--hero-size", `${res.size.toFixed(2)}px`);
        frame.style.setProperty("--text-hero", `${res.size.toFixed(2)}px`);
        frame.style.setProperty("--split-left", `${res.left.toFixed(1)}px`);
        frame.style.setProperty("--split-gap", `${res.gap.toFixed(1)}px`);
        frame.style.setProperty("--split-right", `${res.right.toFixed(1)}px`);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    mq.addEventListener("change", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", measure);
      clear();
    };
  }, [variants]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const full = profile === "full";

    const chars = root.querySelectorAll<HTMLElement>("[data-assemble] .ch");
    const script = root.querySelector<HTMLElement>("[data-script]");
    const enter = root.querySelectorAll<HTMLElement>("[data-enter]");
    const clips = root.querySelectorAll<HTMLElement>("[data-intro-clip]");

    // Úvod (malá fotka → celá obrazovka) len RAZ za návštevu a len vo
    // full. SPEC §6: úvodná animácia najviac raz za session a nesmie
    // blokovať obsah (text je čitateľný do ~1,5 s).
    let intro = false;
    if (full) {
      try {
        intro = window.sessionStorage.getItem(INTRO_KEY) !== "1";
        window.sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        intro = false;
      }
    }
    // atribút z hlavičkového skriptu už nie je potrebný (CSS poistka)
    document.documentElement.removeAttribute("data-intro");

    const ctx = gsap.context(() => {
      root.querySelectorAll("[data-assemble]").forEach((w) => w.classList.add("is-assembled"));
      if (script) script.classList.add("is-drawn");
      enter.forEach((el) => el.classList.add("is-entered"));

      if (!full) {
        // LITE: len jednoduché prelínanie, nič sa nehýbe
        gsap.fromTo(chars, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.out", clearProps: "opacity" });
        if (script) gsap.fromTo(script, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.2, clearProps: "opacity" });
        gsap.fromTo(enter, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.3, clearProps: "opacity" });
        return;
      }

      // ── FULL: úvod podľa eladiodieste.com (zmerané, koncept) ──────
      const t0 = intro ? 0.55 : 0.05; // písmená štartujú počas rozpínania fotky
      if (intro) {
        // 1) čierna obrazovka → malá fotka v strede (~25 % šírky) sa
        //    rozpína na celý rám. Orez (clip-path) aj zväčšenie obrázka
        //    zvnútra (1,25 → 1) = pocit „priblíženia" ako na Dieste.
        clips.forEach((c) => c.classList.add("is-intro"));
        gsap.fromTo(
          clips,
          { clipPath: "inset(36% 37.5% 36% 37.5% round 1.25rem)" },
          { clipPath: "inset(0% 0% 0% 0% round 0rem)", duration: 1.7, ease: "power3.inOut", delay: 0.15, clearProps: "clipPath" },
        );
        gsap.fromTo(
          root.querySelectorAll("[data-intro-clip] > *"),
          { scale: 1.25 },
          { scale: 1, duration: 2.1, ease: "power3.out", delay: 0.15, clearProps: "transform" },
        );
      }
      // 2) písmená: zjavia sa NATIAHNUTÉ do výšky a úzke a „dosadnú"
      //    na tvar (od spodnej hrany), postupne po písmenách
      gsap.fromTo(
        chars,
        { opacity: 0, scaleX: 0.35, scaleY: 1.9, transformOrigin: "50% 100%" },
        {
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.06,
          delay: t0,
          clearProps: "transform,opacity",
        },
      );
      // 3) ozdobné slovo sa „napíše" zľava doprava
      if (script) {
        gsap.fromTo(
          script,
          { clipPath: "inset(-20% 100% -20% 0%)" },
          { clipPath: "inset(-20% 0% -20% 0%)", duration: 1.3, ease: "power2.inOut", delay: t0 + 0.75 },
        );
      }
      // 4) karta a texty prídu potichu na konci
      gsap.fromTo(
        enter,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.8, ease: "beli-out", stagger: 0.08, delay: t0 + 1.1, clearProps: "transform,opacity" },
      );

      // ── Pri scrolle: text sa „schová do boku" (Dieste) ────────────
      //    Hero sa PRIPNE na ~75 % výšky okna scrollu: fotka stojí,
      //    BELI odíde hore doľava, WOOD + „masív" doprava (úplne mimo
      //    obrazovku), karta a popisky zmiznú; potom stránka pokračuje.
      //    Len na širokom okne (mobil je aj tak profil lite). Scrub =
      //    pohyb presne sleduje scroll; len transform/opacity → plynulé.
      if (!window.matchMedia("(min-width: 768px)").matches) return;
      const exit = gsap.timeline({
        defaults: { ease: "power2.in" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${window.innerHeight * 0.75}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          // pin vyššie na stránke, ale vzniká až po pine „Vybraných prác"
          // → musí sa prepočítať PRVÝ, inak by tie ďalej dole mali zlé pozície
          refreshPriority: 1,
        },
      });
      exit
        .to("[data-half='beli']", { x: () => -window.innerWidth * 0.75, y: () => -window.innerHeight * 0.28 }, 0)
        .to("[data-half='wood'], [data-exit='right']", { x: () => window.innerWidth * 0.8 }, 0)
        .to("[data-fade-on-scroll]", { opacity: 0, ease: "power1.out", duration: 0.45 }, 0)
        // fotka aj výrez sa približujú SPOLU (inak by sa rozišli) — vo
        // všetkých podobách hero (skryté sa nekreslia, ale po prepnutí
        // témy musia byť v rovnakom stave)
        .to(root.querySelectorAll("[data-hero-layer]"), { scale: 1.06, ease: "none" }, 0);
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }, root);

    // POISTKA: nech sa s animáciou stane čokoľvek, po 4,5 s musí byť
    // všetok text aj fotka viditeľná. Úvod dobehne najneskôr za ~3 s.
    const deadline = window.setTimeout(() => {
      gsap.set(chars, { clearProps: "transform,opacity" });
      gsap.set(enter, { clearProps: "opacity,transform" });
      gsap.set(clips, { clearProps: "clipPath" });
      if (script) gsap.set(script, { clipPath: "inset(-20% 0% -20% 0%)", opacity: 1 });
    }, 4500);

    return () => {
      window.clearTimeout(deadline);
      ctx.revert();
    };
  }, [profile]);

  return (
    // overflow-x-clip: odchádzajúce BELI / WOOD nesmú rozšíriť stránku
    // data-light-hero: je medzi podobami hero svetlá (tmavý text v téme Svetlá)?
    // CSS (app/globals.css „Svetlý hero") ho použije len pri data-theme="light".
    <section
      ref={rootRef}
      data-light-hero={variants.some((v) => v.light) ? "" : undefined}
      className="relative h-[100svh] min-h-[620px] overflow-x-clip p-2 md:p-3"
    >
      {/* data-hero-photo: navigácia nad ňou prepne na svetlý text (Navbar) */}
      <div data-hero-photo className="relative h-full overflow-hidden rounded-xl [container-type:size]">
        {/* 1) fotka cez celý rám — jedna podoba na tému (Filip 2026-12-08).
               data-hero-for = témy, v ktorých je podoba viditeľná; ostatné
               skryje CSS (app/globals.css → „Hero podľa témy") → prepnutie
               témy vymení fotku bez obnovenia stránky a bez posunu
               rozloženia (všetky vrstvy sú absolútne v pevnom ráme).
               Načítanie: lazy + vysoká priorita (pozri Photo → fetchPriority).
               data-intro-clip: orez pre úvod (malá fotka → celý rám) */}
        {variants.map(({ themes, work }) => (
          <div key={themes.join("-")} data-hero-for={themes.join(" ")}>
            <div data-intro-clip data-hero-layer className="absolute inset-0">
              <Photo
                src={work.img}
                alt={work.img ? work.name : t.heroPhotoAlt}
                soonLabel={soonLabel}
                tone={work.tone}
                // hero je vždy výrez na celú obrazovku; len ohnisko (lib/photoFrame.ts)
                place="hero"
                frame={work.frames[0] ?? null}
                sizes={heroSizes(work.frames[0] ?? work.photoSize)}
                fetchPriority="high"
                labelPlacement="none"
                rounded={false}
                className="h-full w-full"
              />
            </div>
          </div>
        ))}
        {/* 2) stmavenie — rovná vrstva, nie prechod (DESIGN.md: bez gradientov) */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[var(--hero-dim)]" />

        {/* 3) obrie BELIWOOD */}
        <h1 className="pointer-events-none absolute inset-x-0 top-[calc(var(--nav-h)+16vh)] text-center text-hero font-medium text-on-photo md:top-[14%]">
          <span className="sr-only">BELIWOOD</span>
          {/* BELI a WOOD sú samostatné polovice: pri scrolle odchádzajú
              každá na inú stranu (Dieste). Bez overflow-hidden — písmená
              sa pri skladaní na chvíľu natiahnu nad riadok. */}
          <span aria-hidden className="block">
            <span data-assemble className="inline-block py-[0.06em] align-top">
              {["BELI", "WOOD"].map((half) => (
                <span key={half} data-half={half.toLowerCase()} className="inline-block">
                  {half.split("").map((ch, i) => (
                    <span key={i} className="ch inline-block">
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </span>
          </span>
        </h1>

        {/* 4) vyrezaný predmet NAD písmenami — rovnaký rozmer ako fotka
               a rovnaký box (object-cover), takže presne sedí. Stmavený
               ako fotka pod vrstvou stmavenia (--hero-bright 0.7), inak by
               mal svetlejší okraj ako jeho okolie. */}
        {variants.map(({ themes, work }, vi) => {
          if (!work.cutout) return null;
          const pos = cutoutStyle(work);
          return (
            <div key={themes.join("-")} data-hero-for={themes.join(" ")} data-variant={vi}>
              <div data-intro-clip data-hero-layer className="pointer-events-none absolute inset-0">
                {pos ? (
                  // VÝREZ Z ADMINA (Matej ho v admine potiahne na miesto) —
                  // poloha z cutoutStyle vyššie.
                  //
                  // OBAL cez celý rám (Filip 2026-12-06, chyba na produkcii): úvodná
                  // animácia zväčšuje „[data-intro-clip] > *" (1,25 → 1) a na konci
                  // zmaže inline `transform` (clearProps). Keď bol priamym potomkom
                  // samotný <img>, GSAP mu prepísal a potom zmazal translate(-50%,-50%)
                  // → výrez sedel o polovicu svojej veľkosti vpravo a dole.
                  // Teraz animácia zväčšuje tento obal okolo stredu rámu — presne ako
                  // fotku — a <img> sa centruje vlastnosťou `translate` (nie
                  // `transform`), na ktorú GSAP nesiaha.
                  <div className="absolute inset-0">
                    {/* eslint-disable-next-line @next/next/no-img-element -- presná poloha s priehľadnosťou */}
                    <img
                      src={work.cutout}
                      alt=""
                      aria-hidden
                      data-hero-cutout
                      // lazy: výrez skrytej témy sa nestiahne (ako fotka)
                      loading="lazy"
                      fetchPriority="high"
                      className="absolute max-w-none [filter:brightness(var(--hero-bright))]"
                      style={pos}
                    />
                  </div>
                ) : (
                  // ukážka na vývoj: výrez má rovnaké rozmery ako fotka → presne sedí
                  // eslint-disable-next-line @next/next/no-img-element -- musí presne sedieť na fotke (rovnaký box, object-cover)
                  <img src={work.cutout} alt="" aria-hidden loading="lazy" className="h-full w-full object-cover [filter:brightness(var(--hero-bright))]" />
                )}
              </div>
            </div>
          );
        })}

        {/* 5) ozdobné slovo (Ephesis) — ako „cotta" v TERRA: tesne POD
               spodnou hranou názvu (nedotýka sa jej), zarovnané na koniec
               slova a nad vyrezaným predmetom.
               Výpočet v jednotkách veľkosti názvu (--hero-size = 1em názvu):
                 vrch názvu = rovnaký „top" ako pri <h1>
                 + 0,8 em  = spodok písmen (riadkovanie 0,8 + odsadenie)
                 koniec slova ≈ stred + 2,3 em (BELIWOOD má šírku ~4,55 em) */}
        <p
          data-exit="right"
          aria-hidden
          className="pointer-events-none absolute top-[calc(var(--nav-h)+16vh+var(--hero-size)*0.8)] left-[var(--split-right,calc(50%+var(--hero-size)*2.32))] md:left-[calc(50%+var(--hero-size)*(2.32-var(--hero-script-shift,0)))] -translate-x-full font-script text-[calc(var(--hero-size)*0.58)] leading-none whitespace-nowrap text-on-photo md:top-[calc(14%+var(--hero-size)*0.8)]"
        >
          <span data-script className="inline-block px-[0.1em]">
            {t.heroScript}
          </span>
        </p>


        {/* popisky po stranách */}
        <p
          data-enter
          data-fade-on-scroll
          className={`absolute top-[calc(var(--nav-h)+1.25rem)] left-5 hidden rounded-full px-3 py-1 text-label text-on-photo md:left-8 md:block ${HERO_GLASS}`}
        >
          [{t.heroPlace}]
        </p>

        {/* 6) sklenená karta s údajmi o diele (components/ui/GlassCard) —
               ku každej podobe hero, lebo fotka v inej téme môže patriť
               inému dielu. Skrytá karta (display: none) nie je ani
               v poradí klávesnice, ani pre čítačku. */}
        {variants.map(({ themes, work }) => (
          <div key={themes.join("-")} data-hero-for={themes.join(" ")}>
            <GlassCard
              data-enter
              data-fade-on-scroll
              label={t.cardTitle}
              title={work.name}
              sampleLabel={work.sample ? t.sample : undefined}
              rows={cardRows(work)}
              soonLabel={soonLabel}
              link={work.id !== null ? { href: `/${lang}/portfolio/${work.id}`, label: t.heroView } : undefined}
              className="absolute inset-x-3 bottom-3 md:inset-x-auto md:bottom-[9%] md:left-[5%] md:w-[min(23rem,32vw)]"
            />
          </div>
        ))}

        {/* krátky text v dvoch stĺpcoch + „Scroll" (počítač) — na TMAVOM SKLE
            ako karta vľavo (Filip 2026-12-08). Predtým text ležal priamo na
            fotke: na svetlej lúke (Pôvodná) a stole (Tmavá) mal len ~3 : 1.
            Sklo je nezávislé od témy aj fotky (DESIGN.md: svetlý text nad
            fotkou vždy na tmavom skle). Spodok zarovnaný s kartou (9 %). */}
        <div
          data-enter
          data-fade-on-scroll
          className={`absolute right-[5%] bottom-[9%] hidden w-[min(36rem,40vw)] rounded-md p-4 text-label leading-relaxed text-on-photo md:block md:p-5 ${HERO_GLASS}`}
        >
          <div className="grid grid-cols-2 gap-8 text-pretty">
            <p>{t.heroText1}</p>
            <p>{t.heroText2}</p>
          </div>
          <a href={`#${nextId}`} className="mt-4 ml-auto flex w-fit items-center gap-2">
            {t.heroScroll}
            <Arrow dir="down" />
          </a>
        </div>
      </div>
    </section>
  );
}
