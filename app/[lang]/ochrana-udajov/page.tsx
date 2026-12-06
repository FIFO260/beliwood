// ============================================================
// app/[lang]/ochrana-udajov/page.tsx — OCHRANA ÚDAJOV (fáza 3)
// ============================================================
// Filip 2026-12-01: pokojná čitateľná stránka — obrí nadpis, text
// v stĺpci do 65 znakov na riadok, sekcie číslované [01] [02] …,
// na počítači vľavo obsah (odkazy na sekcie), ktorý ostáva na mieste.
//
// Texty sú v slovníkoch (privacy.*), nič sa tu nemení na obsahu:
//  - odseky oddelené prázdnym riadkom (\n\n), zoznamy znakom „|",
//  - sekcia s prázdnym nadpisom sa nezobrazí (dá sa skryť len úpravou
//    slovníka),
//  - číslo v nadpise slovníka („1. Prevádzkovateľ") nahradí štítok [01].
// Opravené oproti predošlej verzii: vnorený <main> (layout už <main>
// má) a zdvojený riadok © (je v päte).
// ============================================================

import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata } from "@/lib/seo";
import PageTitle from "@/components/ui/PageTitle";
import StickyAside from "@/components/fx/StickyAside";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "/ochrana-udajov", title: m.privacy.title, description: m.privacy.description });
}

/** „1. Prevádzkovateľ" → „Prevádzkovateľ" (číslo ukáže štítok [01]) */
const stripNumber = (h: string) => h.replace(/^\s*\d+\.\s*/, "");
const pad = (n: number) => String(n).padStart(2, "0");

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts)
  const lang = langOrNotFound(rawLang);
  const t = (await getDictionary(lang)).privacy;

  const sections = [
    { h: t.s1h, p: t.s1p },
    { h: t.s2h, p: t.s2p, list: t.s2list },
    { h: t.s3h, p: t.s3p },
    { h: t.s4h, p: t.s4p },
    { h: t.s5h, p: t.s5p, list: t.s5list, end: t.s5end },
    { h: t.s6h, p: t.s6p, list: t.s6list, end: t.s6end },
    { h: t.s7h, p: t.s7p },
    { h: t.s8h, p: t.s8p },
  ]
    .filter((s) => s.h.trim() !== "")
    .map((s, i) => ({ ...s, n: pad(i + 1), id: `sekcia-${i + 1}`, title: stripNumber(s.h) }));

  return (
    <>
      <PageTitle text={t.title} label={t.updated} />
      <section className="px-gutter pt-16 pb-section md:pt-24">
        <div className="grid gap-12 md:grid-cols-12 md:gap-gutter">
          {/* obsah: len počítač (na mobile by len odďaľoval text) */}
          <aside className="hidden md:col-span-3 md:block">
            <StickyAside>
              <nav aria-label={t.toc}>
                <p className="mb-4 text-label text-muted">[{t.toc}]</p>
                <ol className="flex flex-col gap-2 text-label">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="flex gap-3 text-muted hover:text-fg">
                        <span className="tabular-nums">{s.n}</span>
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </StickyAside>
          </aside>

          <div className="md:col-span-8 md:col-start-5">
            <p className="max-w-[60ch] text-lead">{t.intro}</p>
            {sections.map((s) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-h`}
                // scroll-mt: kotva z obsahu neskončí pod navigáciou
                className="mt-14 scroll-mt-[calc(var(--nav-h)+2rem)] border-t border-line pt-8 md:mt-16"
              >
                <h2 id={`${s.id}-h`} className="flex items-baseline gap-4 text-headline font-medium">
                  <span className="text-label font-normal text-muted tabular-nums">[{s.n}]</span>
                  {s.title}
                </h2>
                <div className="mt-6 flex max-w-[65ch] flex-col gap-4 text-body">
                  {s.p.split("\n\n").map((para, j) => (
                    // whitespace-pre-line: v slovníku sú aj jednoduché zalomenia (adresa, e-mail)
                    <p key={j} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                  {s.list && (
                    <ul className="flex flex-col gap-2">
                      {s.list.split("|").map((item, j) => (
                        <li key={j} className="flex items-start gap-3">
                          <span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-accent" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.end && <p>{s.end}</p>}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
