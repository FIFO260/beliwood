"use client";

// ============================================================
// components/DevMenuDebug.tsx — ladiaci štítok pre mobilné menu (LEN vývoj)
// ============================================================
// Filip 2026-12-08: na skutočnom iPhone (Safari, http://192.168.x.y:3000)
// sa stránka za otvoreným menu dala posúvať, hoci v emulácii (Playwright
// WebKit) všetko fungovalo. Štítok vľavo dole ukáže priamo na telefóne,
// čo sa naozaj deje:
//   JS        — prebehla hydratácia? (server pošle „nie", prehliadač po
//               spustení Reactu prepíše na „áno"; ak ostane „nie", JavaScript
//               sa na telefóne nespustil a menu je len záloha bez JS)
//   menu      — je <details> otvorený?
//   body      — position / top na <body> (zámok scrollu = fixed, −scrollY)
//   overflow  — html / body (computed)
//   touch     — je zapnutý zámok dotykov (touchmove listener v Navbar)?
//   smoother  — beží ScrollSmoother (plynulý scroll)?
//   profil    — data-motion na <html> (full / lite / reduced)
//   y         — window.scrollY
//   host, verzia — aby bolo isté, že telefón beží na TOMTO serveri a kóde
//
// Vykreslí sa len v `next dev` (podmienka v app/[lang]/layout.tsx) a nikdy
// neblokuje dotyky (pointer-events: none). Obnovuje sa 4× za sekundu.
// ============================================================

import { useEffect, useState, useSyncExternalStore } from "react";

/** Zvýš pri každej zmene menu, nech je na telefóne vidno, ktorý kód beží. */
const VERSION = "menu-v4";

interface Snapshot {
  menu: boolean;
  bodyPos: string;
  bodyTop: string;
  htmlOverflow: string;
  bodyOverflow: string;
  touchLock: boolean;
  smoother: boolean;
  profile: string;
  y: number;
  host: string;
}

function read(): Snapshot {
  const html = document.documentElement;
  const body = document.body;
  const w = window as Window & { __menuTouchLock?: boolean; __smoother?: unknown };
  return {
    menu: !!document.querySelector<HTMLDetailsElement>("header details")?.open,
    bodyPos: getComputedStyle(body).position,
    bodyTop: body.style.top || "—",
    htmlOverflow: getComputedStyle(html).overflowY,
    bodyOverflow: getComputedStyle(body).overflowY,
    touchLock: !!w.__menuTouchLock,
    smoother: !!w.__smoother,
    profile: html.dataset.motion ?? "—",
    y: Math.round(window.scrollY),
    host: location.host,
  };
}

export default function DevMenuDebug() {
  // na serveri a pri hydratácii false → v HTML je „JS: nie"
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [s, setS] = useState<Snapshot | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => setS(read()), 250);
    return () => window.clearInterval(id);
  }, []);

  const yes = (v: boolean) => (v ? "áno" : "nie");
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed bottom-16 left-2 z-[70] rounded-md bg-black/80 px-2 py-1.5 font-mono text-[10px] leading-snug text-white"
    >
      <div>
        {VERSION} · JS: <b className={hydrated ? "text-green-400" : "text-red-400"}>{yes(hydrated)}</b>
      </div>
      {s && (
        <>
          <div>
            menu: {yes(s.menu)} · touch: {yes(s.touchLock)}
          </div>
          <div>
            body: {s.bodyPos} top {s.bodyTop}
          </div>
          <div>
            overflow html/body: {s.htmlOverflow}/{s.bodyOverflow}
          </div>
          <div>
            smoother: {yes(s.smoother)} · profil: {s.profile} · y {s.y}
          </div>
          <div>{s.host}</div>
        </>
      )}
    </div>
  );
}
