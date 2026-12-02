import { NextRequest, NextResponse } from 'next/server';
import { locales, defaultLocale, type Locale } from './lib/i18n-config';

// ============================================================
// Výber jazyka podľa prehliadača (hlavička Accept-Language)
// ============================================================
// Prehliadač posiela zoznam jazykov s váhou q (0–1), napr.:
//   "de-DE,de;q=0.9,en;q=0.8,sk;q=0.5"
// = najradšej nemčina, potom angličtina, nakoniec slovenčina.
//
// PREČO nie pôvodné `acceptLang.includes(locale)`:
// Prechádzalo NAŠE jazyky v poradí sk, en, de, pl a vrátilo prvý,
// ktorý sa v reťazci vyskytol KDEKOĽVEK. Nemec s hlavičkou vyššie
// teda dostal angličtinu ("en" je v zozname skôr ako "de"), a váhy q
// sa úplne ignorovali. Navyše hľadanie podreťazca vie trafiť omylom
// (napr. "en" je aj v "en-GB", ale aj v nesúvisiacich hodnotách).
//
// Teraz: hlavičku rozdelíme na položky, zoradíme podľa q a vrátime
// prvý jazyk, ktorý podporujeme. Regionálny variant (de-AT, en-GB)
// berieme podľa hlavného jazyka (de, en).
// ============================================================

/** Rozparsuje Accept-Language na jazyky zoradené podľa preferencie. */
function parseAcceptLanguage(header: string): string[] {
  return header
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      const qParam = params.find((p) => p.trim().startsWith('q='));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1; // bez q = 1
      return {
        // "de-AT" → "de"; malé písmená, lebo hlavička nie je citlivá na veľkosť
        lang: tag.trim().toLowerCase().split('-')[0],
        q: Number.isFinite(q) ? q : 0,
        index, // pri rovnakej váhe rozhoduje poradie v hlavičke
      };
    })
    .filter((item) => item.lang && item.lang !== '*' && item.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map((item) => item.lang);
}

function getLocale(request: NextRequest): Locale {
  const header = request.headers.get('accept-language') ?? '';
  for (const lang of parseAcceptLanguage(header)) {
    if ((locales as readonly string[]).includes(lang)) return lang as Locale;
  }
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const hasLocale = locales.some(
    (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
  );
  if (hasLocale) return NextResponse.next();

  const locale = getLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next|api|admin|dev|favicon|uploads|logo|.*\\..*).*)'],
};
