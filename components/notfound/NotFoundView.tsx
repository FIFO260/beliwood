// ============================================================
// components/notfound/NotFoundView.tsx — vzhľad stránky 404
// ============================================================
// Filip 2026-12-01: obrie rozdelené „40 / 4" (ako „Napíš / mi." na
// domove), jedna veta a pilulka späť na úvod.
// Bez hookov → použije ho aj app/global-not-found.tsx (ten nemá
// navigáciu ani profil pohybu). Pohyb pridáva NotFoundContent.
// Stav odpovede 404 zabezpečuje Next.js (notFound() / not-found.tsx).
// ============================================================

import Link from "next/link";
import Arrow from "@/components/ui/Arrow";

export interface NotFoundTexts {
  title: string;
  text: string;
  back: string;
}

export default function NotFoundView({
  t,
  homeHref,
  extra,
}: {
  t: NotFoundTexts;
  homeHref: string;
  /** voliteľný druhý jazyk pod textom (global-not-found) */
  extra?: NotFoundTexts;
}) {
  return (
    <section
      aria-labelledby="nf-title"
      className="flex min-h-[100svh] flex-col justify-between px-gutter pt-[calc(var(--nav-h)+3rem)] pb-10"
    >
      {/* „404" je len obraz čísla; nadpis pre čítačku je text stránky */}
      <p aria-hidden className="text-giant font-medium tabular-nums">
        <span data-nf="left" className="block">
          40
        </span>
        <span data-nf="right" className="block text-right">
          4
        </span>
      </p>
      <div data-nf="rest" className="mt-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 id="nf-title" className="text-headline font-medium">
            {t.title}
          </h1>
          <p className="mt-3 max-w-[46ch] text-body text-muted">{t.text}</p>
          {extra && (
            <p lang="en" className="mt-6 max-w-[46ch] text-label text-muted">
              {extra.title}. {extra.text}
            </p>
          )}
        </div>
        <Link
          href={homeHref}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
        >
          {t.back}
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
