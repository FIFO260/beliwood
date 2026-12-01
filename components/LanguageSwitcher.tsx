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
    <ul aria-label={label} className="flex items-center gap-2.5 text-label">
      {locales.map((locale) => {
        const current = locale === currentLang;
        return (
          <li key={locale}>
            <Link
              href={hrefFor(locale)}
              hrefLang={locale}
              lang={locale}
              aria-current={current ? "true" : undefined}
              className={current ? "text-fg" : "text-muted transition-colors hover:text-fg"}
            >
              {locale.toUpperCase()}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
