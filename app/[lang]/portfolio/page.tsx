// ============================================================
// app/[lang]/portfolio/page.tsx — PORTFÓLIO: celá časová os (fáza 3)
// ============================================================
// Filip 2026-12-01 (3 kolá otázok):
//  - obrí nadpis „Portfólio" s počtom [12 diel], písmená sa poskladajú,
//  - filtre: Všetko · Nábytok · Doplnky · Objekty (odkazy ?kategoria=,
//    fungujú aj bez JS; mapovanie starých kategórií v lib/categories.ts),
//  - časová os ako na domovskej stránke + panel rokov vľavo (počítač).
//
// Dáta: lib/works.ts (portfolio_items + zatiaľ aj stará tabuľka
// products, bez cien). Pri výpadku DB pokojná poznámka, nie chyba 500.
// Server komponent — celý obsah je v HTML aj bez JavaScriptu.
// ============================================================

import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata } from "@/lib/seo";
import { getWorks, groupByYear } from "@/lib/works";
import { FILTER_GROUPS, parseFilter } from "@/lib/categories";
import { plural } from "@/lib/plural";
import PageTitle from "@/components/ui/PageTitle";
import FilterPills from "@/components/ui/FilterPills";
import Timeline from "@/components/timeline/Timeline";
import Note from "@/components/ui/Note";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "/portfolio", title: m.portfolio.title, description: m.portfolio.description });
}

export default async function PortfolioPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts)
  const lang = langOrNotFound(rawLang);
  const [dict, sp] = await Promise.all([getDictionary(lang), searchParams]);
  const t = dict.portfolio;
  // ?kategoria= z URL overíme — neznáma hodnota = bez filtra
  const filter = parseFilter(sp.kategoria);

  const { works, failed } = await getWorks(dict.scenes.worksPiece, lang);
  const shown = filter ? works.filter((w) => w.group === filter) : works;

  const base = `/${lang}/portfolio`;
  const pills = [
    { key: "all", label: t.all, href: base, active: filter === null },
    ...FILTER_GROUPS.map((g) => ({ key: g, label: t[g], href: `${base}?kategoria=${g}`, active: filter === g })),
  ];

  return (
    <>
      <PageTitle text={t.title} label={failed ? undefined : plural(t.count, shown.length, lang)}>
        {/* filtre len keď je čo filtrovať */}
        {works.length > 0 && <FilterPills items={pills} label={t.filterLabel} />}
      </PageTitle>

      <section aria-label={t.title} className="px-gutter pt-16 pb-section md:pt-24">
        {failed ? (
          <Note>{t.dbDown}</Note>
        ) : works.length === 0 ? (
          <Note>{t.none}</Note>
        ) : shown.length === 0 ? (
          <Note>{t.empty}</Note>
        ) : (
          <Timeline
            groups={groupByYear(shown)}
            lang={lang}
            // len 2 texty (nie celý dict.scenes — props idú do HTML)
            t={{ sample: dict.scenes.sample, heroPhotoAlt: dict.scenes.heroPhotoAlt }}
            soonLabel={dict.ui.soon}
            railOtherLabel={t.railOther}
            rail={t.rail}
            // prvá fotka osi je nad zlomom = LCP (varovanie next dev)
            priorityFirst
          />
        )}
      </section>
    </>
  );
}
