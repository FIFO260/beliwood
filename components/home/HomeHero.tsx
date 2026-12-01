"use client";

// ============================================================
// components/home/HomeHero.tsx — scéna 1: fotka cez celú obrazovku
// ============================================================
// Podľa Filipovej spätnej väzby (docs/ref/koncept-redizajn.md →
// „Spätná väzba Filipa na prototyp", Pinterest ukážky JAPAN a TERRA).
//
// VRSTVY (zdola nahor) v jemne zaoblenom ráme cez celú obrazovku:
//   1. fotka diela (+ vírenie kurzorom, ak je skutočná fotka)
//   2. stmavenie (rovná tmavá vrstva → text je čitateľný na každej fotke)
//   3. obrie „BELIWOOD" cez celú šírku (skladá sa po písmenách)
//   4. VYREZANÝ PREDMET (PNG bez pozadia) — prekryje písmená = efekt
//      hĺbky ako hora v JAPAN alebo dom v TERRA. Voliteľné: bez neho
//      je text len cez fotku.
//   5. ozdobné slovo „masív" písmom Ephesis (ako „cotta" v TERRA),
//      „napíše sa" zľava doprava
//   6. body (hotspoty) na detailoch fotky — zatiaľ UKÁŽKA [ukážka],
//      skutočné pozície nastaví Filip v admine (fáza 4)
//   7. sklenená karta s údajmi o diele v zátvorkách
// Okolo: popisky po stranách, krátky text v dvoch stĺpcoch, „Scroll".
//
// Navigácia je priehľadná NAD touto fotkou (components/Navbar.tsx).
//
// Profil pohybu:
//   full    — skladanie písmen, písanie slova, jemná paralaxa pri
//             scrolle, vírenie fotky, pulzovanie bodov
//   lite    — skladanie a písanie (kratšie), bez paralaxy a vírenia
//   reduced — všetko hneď na mieste
// Bez JS: statické rozloženie, všetko viditeľné (CSS poistky).
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import StirCanvas from "@/components/fx/StirCanvas";
import { useMotion } from "@/components/fx/MotionProvider";
import { gsap, setupGsap } from "@/components/fx/gsap";
import type { HomeWork } from "@/lib/homeData";

interface HeroT {
  heroScript: string;
  heroSide1: string;
  heroSide2: string;
  heroSide3: string;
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
  hotspotsLabel: string;
  hsGrain: string;
  hsJoint: string;
  hsEdge: string;
  sample: string;
}

/** Bod na fotke: krúžok s bodkou; popis sa ukáže pri hoveri / fokuse. */
function Hotspot({ x, y, label, sample }: { x: number; y: number; label: string; sample?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        className="relative block -translate-x-1/2 -translate-y-1/2 p-2"
      >
        <span className="sr-only">
          {label}
          {sample ? ` (${sample})` : ""}
        </span>
        {/* pulzujúci krúžok (CSS animácia; v reduced ju vypne globals.css) */}
        <span aria-hidden className="hotspot-ring absolute inset-0 m-auto h-7 w-7 rounded-full border border-on-photo/60" />
        <span aria-hidden className="relative block h-2.5 w-2.5 rounded-full bg-on-photo" />
      </button>
      {/* popis vedľa bodu (sklo, pilulka) */}
      <span
        aria-hidden
        className={`pointer-events-none absolute top-0 left-4 -translate-y-1/2 rounded-full border border-on-photo/20 bg-black/35 px-3 py-1 text-label whitespace-nowrap text-on-photo backdrop-blur-md transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      >
        {label}
        {sample && <span className="ml-2 text-on-photo/70">[{sample}]</span>}
      </span>
    </li>
  );
}

export default function HomeHero({
  t,
  work,
  soonLabel,
  nextId,
  lang,
}: {
  t: HeroT;
  work: HomeWork;
  soonLabel: string;
  nextId: string;
  lang: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const cutoutRef = useRef<HTMLDivElement>(null);
  const { profile } = useMotion();
  const getImage = useCallback(() => photoRef.current?.querySelector("img") ?? null, []);

  // Body na fotke: skutočné z adminu (fáza 4), inak ukážka [ukážka].
  const sample = !work.hotspots?.length;
  const hotspots = work.hotspots?.length
    ? work.hotspots
    : [
        { x: 33, y: 60, label: t.hsGrain },
        { x: 58, y: 48, label: t.hsJoint },
        { x: 71, y: 69, label: t.hsEdge },
      ];

  // Riadky karty. Pri zástupnom diele ukážeme všetky (aby bolo vidieť
  // vzhľad) s [čoskoro]; pri skutočnom len vyplnené údaje.
  const rows: [string, string | number | null][] = [
    [t.cardWood, work.wood],
    [t.cardYear, work.year],
    [t.cardSize, work.dimensions],
    [t.cardCategory, work.category],
  ];
  const shownRows = work.id === null ? rows : rows.filter(([, v]) => v !== null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || profile === "reduced") return;
    setupGsap();
    const full = profile === "full";

    const chars = root.querySelectorAll<HTMLElement>("[data-assemble] .ch");
    const script = root.querySelector<HTMLElement>("[data-script]");
    const enter = root.querySelectorAll<HTMLElement>("[data-enter]");

    const ctx = gsap.context(() => {
      // 1) skladanie písmen BELIWOOD
      //    .is-assembled vypne CSS skrytie (globals.css) — odteraz drží
      //    stav len GSAP; po dobehnutí zmaže inline štýly → písmená ostanú
      root.querySelectorAll("[data-assemble]").forEach((w) => w.classList.add("is-assembled"));
      gsap.fromTo(
        chars,
        { yPercent: 105 },
        {
          yPercent: 0,
          duration: full ? 1.1 : 0.7,
          ease: "beli-out",
          stagger: full ? 0.05 : 0.03,
          delay: 0.1,
          clearProps: "transform",
        },
      );
      // 2) ozdobné slovo sa „napíše" zľava doprava (orez clip-path)
      if (script) {
        script.classList.add("is-drawn");
        gsap.fromTo(
          script,
          { clipPath: "inset(-20% 100% -20% 0%)" },
          {
            clipPath: "inset(-20% 0% -20% 0%)",
            duration: full ? 1.4 : 0.9,
            ease: "power2.inOut",
            delay: full ? 0.7 : 0.4,
          },
        );
      }
      // 3) karta, body a popisky prídu potichu po názve
      enter.forEach((el) => el.classList.add("is-entered"));
      gsap.fromTo(
        enter,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "beli-out",
          stagger: 0.08,
          delay: full ? 1.1 : 0.6,
          clearProps: "transform,opacity",
        },
      );

      // 4) jemná paralaxa pri scrolle (len full): fotka sa mierne
      //    priblíži, písmo odchádza rýchlejšie než fotka = hĺbka
      if (full) {
        const st = { trigger: root, start: "top top", end: "bottom top", scrub: 0.5 };
        // fotka a vyrezaný predmet sa priblížia SPOLU (inak by sa rozišli)
        gsap.to([photoRef.current, cutoutRef.current], { scale: 1.1, ease: "none", scrollTrigger: st });
        // názov aj „masív" odchádzajú rovnako → nikdy sa nezrazia
        gsap.to("[data-depth='text']", { yPercent: -35, ease: "none", scrollTrigger: st });
      }
    }, root);

    // POISTKA: nech sa s animáciou stane čokoľvek (výnimka, prerušenie,
    // zaseknutý časovač), po 4,5 s musí byť všetok text viditeľný.
    // Všetky úvodné animácie dobehnú najneskôr za ~2,5 s.
    const deadline = window.setTimeout(() => {
      gsap.set(chars, { clearProps: "transform" });
      gsap.set(enter, { clearProps: "opacity,transform" });
      if (script) gsap.set(script, { clipPath: "inset(-20% 0% -20% 0%)" });
    }, 4500);

    return () => {
      window.clearTimeout(deadline);
      ctx.revert();
    };
  }, [profile]);

  return (
    <section ref={rootRef} className="relative h-[100svh] min-h-[620px] p-2 md:p-3">
      <div className="relative h-full overflow-hidden rounded-xl">
        {/* 1) fotka cez celý rám */}
        <div ref={photoRef} className="absolute inset-0">
          <Photo
            src={work.img}
            alt={work.img ? work.name : t.heroPhotoAlt}
            soonLabel={soonLabel}
            tone={work.tone}
            sizes="100vw"
            priority
            labelPlacement="none"
            rounded={false}
            className="h-full w-full"
          >
            {/* vírenie len nad skutočnou fotkou a bez vyrezaného predmetu
                (deformovaná fotka by sa s výrezom rozišla) */}
            {work.img && !work.cutout && <StirCanvas mode="image" getImage={getImage} />}
          </Photo>
        </div>
        {/* 2) stmavenie — rovná vrstva, nie prechod (DESIGN.md: bez gradientov) */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/30" />

        {/* 3) obrie BELIWOOD */}
        <h1 className="pointer-events-none absolute inset-x-0 top-[calc(var(--nav-h)+16vh)] text-center text-hero font-medium text-on-photo md:top-[14%]">
          <span className="sr-only">BELIWOOD</span>
          <span data-depth="text" aria-hidden className="block">
            <span data-assemble className="inline-block overflow-hidden py-[0.06em] align-top">
              {"BELIWOOD".split("").map((ch, i) => (
                <span key={i} className="ch inline-block">
                  {ch}
                </span>
              ))}
            </span>
          </span>
        </h1>

        {/* 4) vyrezaný predmet NAD písmenami — rovnaký rozmer ako fotka
               a rovnaký box (object-cover), takže presne sedí. Stmavený
               ako fotka pod vrstvou bg-black/30 (brightness 0.7), inak by
               mal svetlejší okraj ako jeho okolie. */}
        {work.cutout && (
          <div ref={cutoutRef} className="pointer-events-none absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- musí presne sedieť na fotke (rovnaký box, object-cover) */}
            <img src={work.cutout} alt="" aria-hidden className="h-full w-full object-cover brightness-[0.7]" />
          </div>
        )}

        {/* 5) ozdobné slovo (Ephesis) — ako „cotta" v TERRA: tesne POD
               spodnou hranou názvu (nedotýka sa jej), zarovnané na koniec
               slova a nad vyrezaným predmetom.
               Výpočet v jednotkách veľkosti názvu (--hero-size = 1em názvu):
                 vrch názvu = rovnaký „top" ako pri <h1>
                 + 0,8 em  = spodok písmen (riadkovanie 0,8 + odsadenie)
                 koniec slova ≈ stred + 2,3 em (BELIWOOD má šírku ~4,55 em) */}
        <p
          data-depth="text"
          aria-hidden
          className="pointer-events-none absolute top-[calc(var(--nav-h)+16vh+var(--hero-size)*0.8)] left-[calc(50%+var(--hero-size)*2.32)] -translate-x-full font-script text-[calc(var(--hero-size)*0.58)] leading-none whitespace-nowrap text-on-photo md:top-[calc(14%+var(--hero-size)*0.8)]"
        >
          <span data-script className="inline-block px-[0.1em]">
            {t.heroScript}
          </span>
        </p>

        {/* 6) body na fotke (ukážka, kým nie sú z adminu) */}
        <ul aria-label={t.hotspotsLabel} data-enter className="absolute inset-0 hidden sm:block">
          {hotspots.slice(0, 3).map((h, i) => (
            <Hotspot key={i} {...h} sample={sample ? t.sample : undefined} />
          ))}
        </ul>

        {/* popisky po stranách */}
        <p
          data-enter
          className="absolute top-[calc(var(--nav-h)+1.25rem)] left-5 hidden text-label text-on-photo/85 md:left-8 md:block"
        >
          [{t.heroPlace}]
        </p>
        <ul
          data-enter
          className="absolute top-[calc(var(--nav-h)+1.25rem)] right-5 hidden flex-col items-end gap-1 text-label text-on-photo/85 md:right-8 md:flex"
        >
          {[t.heroSide1, t.heroSide2, t.heroSide3].map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span aria-hidden className="h-px w-4 bg-on-photo/60" />
              {s}
            </li>
          ))}
        </ul>

        {/* 7) sklenená karta s údajmi o diele */}
        <aside
          data-enter
          aria-label={t.cardTitle}
          className="absolute inset-x-3 bottom-3 rounded-md border border-on-photo/15 bg-black/30 p-4 text-on-photo backdrop-blur-md md:inset-x-auto md:bottom-[9%] md:left-[5%] md:w-[min(23rem,32vw)] md:p-5"
        >
          <p className="flex items-baseline justify-between gap-3 text-body font-medium">
            {work.name}
            {/* ukážková fotka (len vývoj) — nikto si ju nesmie pomýliť s prácou */}
            {work.sample && <span className="text-label font-normal text-on-photo/70">[{t.sample}]</span>}
          </p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-label">
            {shownRows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-on-photo/70">[{k}]</dt>
                <dd>{v ?? `[${soonLabel}]`}</dd>
              </div>
            ))}
          </dl>
          {work.id !== null && (
            <Link
              href={`/${lang}/portfolio/${work.id}`}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-on-photo/40 px-4 py-2 text-label transition-colors hover:bg-on-photo hover:text-black"
            >
              {t.heroView}
              <Arrow />
            </Link>
          )}
        </aside>

        {/* krátky text v dvoch stĺpcoch (počítač) */}
        <div
          data-enter
          className="absolute right-8 bottom-[9%] hidden w-[min(36rem,40vw)] grid-cols-2 gap-8 text-label leading-relaxed text-on-photo/85 md:grid"
        >
          <p>{t.heroText1}</p>
          <p>{t.heroText2}</p>
        </div>

        {/* Scroll */}
        <a
          href={`#${nextId}`}
          className="absolute right-8 bottom-6 hidden items-center gap-2 text-label text-on-photo md:inline-flex"
        >
          {t.heroScroll}
          <Arrow dir="down" />
        </a>
      </div>
    </section>
  );
}
