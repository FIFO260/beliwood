"use client";

// ============================================================
// components/LanguageSwitcher.tsx — výber jazyka (SK EN DE PL)
// ============================================================
// Obyčajné odkazy (<a>) namiesto tlačidiel s router.push: fungujú aj
// bez JavaScriptu, dajú sa otvoriť v novej karte a vyhľadávač vidí
// jazykové verzie. Aktuálny jazyk je zvýraznený a má aria-current.
// hrefLang + lang: čítačka prečíta „DE" po nemecky a vie, kam vedie.
// ============================================================

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales } from "@/lib/i18n-config";

export default function LanguageSwitcher({ currentLang, label }: { currentLang: string; label: string }) {
  const pathname = usePathname() || `/${currentLang}`;

  // /sk/portfolio → /en/portfolio (vymení sa len prvý segment)
  const hrefFor = (lang: string) => {
    const parts = pathname.split("/");
    parts[1] = lang;
    return parts.join("/") || `/${lang}`;
  };

  return (
    // štyri kódy obyčajným písmom (Filip 2026-12-09: bez pilulky, rámov a
    // bodiek); farby cez currentColor (nad fotkou svetlé, inde podľa témy).
    // Aktuálny jazyk = tenké podčiarknutie (ostatné NIE sú stlmené — stlmený text
    // by nad svetlou fotkou stratil kontrast, pozri Navbar.tsx).
    <ul aria-label={label} className="nav-text flex items-center gap-4">
      {locales.map((locale) => {
        const current = locale === currentLang;
        return (
          <li key={locale}>
            <Link
              href={hrefFor(locale)}
              hrefLang={locale}
              lang={locale}
              aria-current={current ? "true" : undefined}
              className={`inline-block py-2 underline-offset-[0.45em] decoration-1 ${
                current ? "underline" : "hover:underline"
              }`}
            >
              {locale.toUpperCase()}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
