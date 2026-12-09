import type { NextConfig } from "next";

// HTTP hlavičky pre bezpečnosť (platia pre každý request)
const securityHeaders = [
  // Zakazuje načítanie stránky v <iframe> — ochrana pred clickjacking útokmi
  { key: "X-Frame-Options", value: "DENY" },
  // Zakazuje prehliadaču "hádať" Content-Type — dôležité pri file uploadoch
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Pri kliknutí na externý odkaz pošle len origin (nie celú URL s cestou)
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // HSTS: vynúti HTTPS na 1 rok (aktívne len cez skutočné HTTPS)
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Vypnutie browser funkcií ktoré nepotrebujeme
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // CSP — definuje odkiaľ môžu prichádzať skripty, štýly, obrázky...
  // 'unsafe-inline' potrebuje Next.js pre hydration; v deve aj 'unsafe-eval' (React HMR)
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // ── Test z mobilu v domácej sieti (Filip 2026-12-06) ─────────────
  // `next dev` blokuje požiadavky na vývojárske zdroje (HMR spojenie,
  // dev endpointy) z iného hostiteľa než localhost → na telefóne cez
  // http://192.168.x.y:3000 sa nespustil JavaScript a prihlásenie
  // (formulár cez fetch) nefungovalo. Povolíme LEN súkromné siete
  // 192.168.*.* (IP telefónu/počítača sa mení) a LEN pri vývoji —
  // `next build` / produkcia túto voľbu ani nedostane.
  // Docs: node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/allowedDevOrigins.md
  ...(process.env.NODE_ENV === "development" ? { allowedDevOrigins: ["192.168.*.*"] } : {}),
  experimental: {
    // Zapína app/global-not-found.tsx — 404 pre adresy, ktoré nepatria
    // žiadnej route. Potrebujeme ho, lebo koreňový layout je v app/[lang]
    // (kvôli <html lang>) a admin má vlastný, takže chýba jeden spoločný
    // layout pre 404. Funkcia je v Next.js 16 označená ako experimentálna
    // (dostupná od 15.4) — pri aktualizácii Next.js skontrolovať jej stav.
    globalNotFound: true,
  },
  images: {
    // Povolené externé domény pre next/image optimalizáciu.
    // V deve idú nahrané obrázky do public/uploads (lokálny súbor),
    // v produkcii (Vercel) do Vercel Blob — odtiaľ *.public.blob.vercel-storage.com.
    //
    // PREČO tu nie je images.unsplash.com ani cswoods.com (odstránené vo fáze 0):
    // web nesmie zobrazovať cudzie ani stock fotky. Zoznam povolených domén je
    // poistka — keby sa cudzia URL dostala do DB, next/image ju odmietne
    // optimalizovať a nezobrazí ju. Pred odstránením bolo overené (read-only SQL),
    // že žiadny riadok v DB na tieto domény neodkazuje.
    // NAJVÄČŠÍ vygenerovaný variant je 2048 px (predvolene by bol aj 3840): telefón s
    // hustotou 3 a fotkou kreslenou ~1 100 px (hero je cover) by si inak vypýtal 3840 px
    // (220 KiB na fotku, Lighthouse 2026-12-09). `sizes` ostáva presné — prehliadač si
    // pýta aspoň kreslenú šírku — a nad 2048 dostane práve 2048. (Filip 2026-12-09)
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  // ── Presmerovania starých adries na novú štruktúru (SPEC §4) ──────
  // PREČO: staré odkazy (Google, záložky, zdieľané linky) majú naďalej
  // fungovať a vyhľadávač má vedieť, že stránka sa natrvalo presunula
  // (prenesie si jej hodnotenie na novú adresu).
  //
  // permanent: true = stav 308. SPEC hovorí o 301 — Next.js 16 podľa
  // dokumentácie ponúka len 307/308. 308 je „trvalé presmerovanie" ako
  // 301, len navyše zachová metódu požiadavky (POST ostane POST);
  // vyhľadávače ho berú rovnako ako 301.
  //
  // :lang(sk|en|de|pl) — presmeruje len skutočné jazyky; iné adresy
  // nechá na 404. Presmerovania bežia PRED proxy.ts, takže /sk/drevo
  // ide priamo na /sk/materialy (bez medzikroku).
  //
  // /products/:id zámerne NIE JE presmerované: detail výrobku zostáva na
  // starej adrese, kým fáza 4 nezlúči výrobky do portfólia (ID sa zatiaľ
  // prekrývajú s portfolio_items).
  async redirects() {
    const lang = ":lang(sk|en|de|pl)";
    return [
      { source: `/${lang}/kolekcia`, destination: "/:lang/portfolio", permanent: true },
      { source: `/${lang}/products`, destination: "/:lang/portfolio", permanent: true },
      { source: `/${lang}/drevo`, destination: "/:lang/materialy", permanent: true },
      { source: `/${lang}/drevo/:id`, destination: "/:lang/materialy/:id", permanent: true },
      { source: `/${lang}/gdpr`, destination: "/:lang/ochrana-udajov", permanent: true },
      // Predaj je vypnutý — namiesto prázdnej 404 pošleme človeka na úvod.
      { source: `/${lang}/checkout`, destination: "/:lang", permanent: true },
      { source: `/${lang}/success`, destination: "/:lang", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
