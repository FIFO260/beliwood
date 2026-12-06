// ============================================================
// lib/auth/clientIp.ts — IP adresa klienta pre limity pokusov
// ============================================================
// PREČO samostatný súbor: je to čistá funkcia (bez databázy), takže
// sa dá otestovať jednotkovým testom (clientIp.test.ts) bez pripojenia
// k DB. Používa ju limit prihlásení (lib/auth/rateLimit.ts) aj starý
// limiter v pamäti (lib/rateLimit.ts).
//
// KOMU VERIŤ (fáza 4c, Filip 2026-12-06):
// Hlavičku x-forwarded-for si vie klient NAPÍSAŤ SÁM (curl -H …).
// Keby jej server veril, útočník by pri každom pokuse poslal inú
// „IP" a limit 10 pokusov na IP by nikdy nenastal.
//  - Na Verceli (VERCEL=1) platí LEN to, čo nastavuje Vercel:
//    x-vercel-forwarded-for (klient ju neprepíše), záložne x-real-ip
//    (Vercel ju tiež prepisuje na svojom okraji siete).
//  - Produkčný build mimo Vercelu (napr. lokálne `next start`):
//    žiadna hlavička nie je dôveryhodná → „unknown" (všetci zdieľajú
//    jedno počítadlo; limit na MENO funguje ďalej).
//  - Vývoj (`next dev`, testy): x-real-ip / x-forwarded-for — tu je
//    podvrhnutie ZÁMER: Robot test limitu posiela vymyslenú IP
//    z testovacieho rozsahu 203.0.113.x, aby nezablokoval localhost.
// ============================================================

/** Premenné prostredia, podľa ktorých sa rozhoduje (kvôli testom ako parameter). */
export interface IpEnv {
  NODE_ENV?: string;
  VERCEL?: string;
}

const first = (value: string | null) => value?.split(",")[0].trim() || null;

export function clientIp(headers: Headers, env: IpEnv = process.env): string {
  // Produkcia (na Verceli je NODE_ENV vždy "production"). Najprv NODE_ENV,
  // až potom VERCEL: `vercel env pull` vie zapísať VERCEL=1 aj do
  // .env.local a `next dev` by sa potom správal ako produkcia.
  if (env.NODE_ENV === "production") {
    // Na Verceli: len hlavičky, ktoré nastavuje Vercel
    if (env.VERCEL === "1") {
      return first(headers.get("x-vercel-forwarded-for")) ?? first(headers.get("x-real-ip")) ?? "unknown";
    }
    // Produkcia mimo Vercelu: nič od klienta neberieme
    return "unknown";
  }
  // Vývoj a testy: hlavičky od klienta (podvrhnutie je tu v poriadku)
  return first(headers.get("x-real-ip")) ?? first(headers.get("x-forwarded-for")) ?? "unknown";
}
