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
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
