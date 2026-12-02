// ============================================================
// components/home/TimelineTeaser.tsx — scéna 5: ukážka časovej osi
// ============================================================
// Nadpis „Časová os" + odkaz na celé portfólio a pod tým spoločná
// časová os (components/timeline/Timeline.tsx — tam je celý popis
// správania a animácií). Celá os s panelom rokov je na /portfolio.
// Server komponent; pohyb rieši klientska Timeline.
// ============================================================

import Link from "next/link";
import Arrow from "@/components/ui/Arrow";
import Timeline from "@/components/timeline/Timeline";
import type { YearGroup } from "@/lib/works";

interface TimelineT {
  sample: string;
  timelineTitle: string;
  timelineAll: string;
  heroPhotoAlt: string;
}

export default function TimelineTeaser({
  groups,
  lang,
  t,
  soonLabel,
  noYearLabel,
}: {
  /** popisok skupiny skutočných diel bez roku („bez roku") */
  noYearLabel: string;
  groups: YearGroup[];
  lang: string;
  t: TimelineT;
  soonLabel: string;
}) {
  return (
    <section aria-labelledby="timeline-title" className="px-gutter py-section">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-20">
        <h2 id="timeline-title" className="text-headline font-medium">
          {t.timelineTitle}
        </h2>
        <Link
          href={`/${lang}/portfolio`}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
        >
          {t.timelineAll}
          <Arrow />
        </Link>
      </div>
      <Timeline groups={groups} lang={lang} t={t} soonLabel={soonLabel} noYearLabel={noYearLabel} />
    </section>
  );
}
