// ============================================================
// components/ui/FilterPills.tsx — filtre ako „pilulky" (odkazy)
// ============================================================
// Filip 2026-12-01: 4 jednoduché kategórie portfólia. Každý filter je
// obyčajný ODKAZ (?kategoria=nabytok) — funguje aj bez JavaScriptu,
// dá sa zdieľať a tlačidlo Späť v prehliadači vráti predošlý filter.
// Aktívny filter má aria-current="page" a plnú pilulku.
// Na mobile sa rad pilulek posúva do strany (nezalomí sa na 3 riadky).
// Server komponent.
// ============================================================

import Link from "next/link";

export interface FilterItem {
  key: string;
  label: string;
  href: string;
  active: boolean;
}

export default function FilterPills({ items, label }: { items: FilterItem[]; /** aria-label navigácie */ label: string }) {
  return (
    <nav aria-label={label} className="-mx-gutter overflow-x-auto px-gutter [scrollbar-width:none]">
      <ul className="flex w-max gap-2">
        {items.map((it) => (
          <li key={it.key}>
            <Link
              href={it.href}
              // scroll={false}: filter nemá vyskočiť na vrch stránky
              scroll={false}
              aria-current={it.active ? "page" : undefined}
              className={`inline-flex rounded-full border px-4 py-2 text-label whitespace-nowrap transition-surface ${
                it.active ? "border-fg bg-fg text-canvas" : "border-line text-fg hover:border-fg"
              }`}
            >
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
