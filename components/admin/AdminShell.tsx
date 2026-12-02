"use client";

// ============================================================
// components/admin/AdminShell.tsx — rám adminu (navigácia)
// ============================================================
// Filip 2026-12-02: Matej pracuje hlavne na Android mobile →
//  - MOBIL: lišta 4 sekcií PRIPNUTÁ DOLE (palcom dosiahnuteľná),
//    ikona + text, aktuálna sekcia zvýraznená; obsah má dole voľné
//    miesto, aby ho lišta neprekrývala (vrátane „safe area" pri
//    gestách na spodku displeja),
//  - POČÍTAČ: tá istá navigácia ako bočný panel vľavo.
// Len tmavá téma, tokeny z DESIGN.md (Operate mode: nič dekoratívne).
// ============================================================

import Link from "next/link";
import { usePathname } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { IconAccount, IconHome, IconMaterials, IconWorks } from "./icons";

const ITEMS = [
  { href: "/admin/diela", label: t.nav.works, Icon: IconWorks },
  { href: "/admin/materialy", label: t.nav.materials, Icon: IconMaterials },
  { href: "/admin/domov", label: t.nav.home, Icon: IconHome },
  { href: "/admin/ucet", label: t.nav.account, Icon: IconAccount },
];

export default function AdminShell({ children, legacy }: { children: React.ReactNode; legacy: boolean }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-[100dvh] text-ui md:pl-56">
      <nav
        aria-label={t.nav.main}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:pb-0"
      >
        <p className="hidden px-6 pt-7 pb-8 text-ui-sm font-medium tracking-wide md:block">{t.brand}</p>
        <ul className="grid grid-cols-4 md:flex md:flex-col md:gap-1 md:px-3">
          {ITEMS.map(({ href, label, Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-ui-sm transition-surface md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-full md:px-4 ${
                    active ? "text-fg md:bg-surface" : "text-muted hover:text-fg"
                  }`}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* pb: miesto pre spodnú lištu na mobile */}
      <main className="w-full min-w-0 flex-1 px-4 pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-10 md:pt-8 md:pb-12">
        {legacy && (
          <p role="status" className="mb-5 rounded-md border border-line bg-surface px-4 py-3 text-ui-sm text-muted">
            {t.common.legacy}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
