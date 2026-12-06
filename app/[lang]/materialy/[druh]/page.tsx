// ============================================================
// app/[lang]/materialy/[druh]/page.tsx — DETAIL DRUHU DREVA (fáza 3)
// ============================================================
// Filip 2026-12-01 („ponechať, zjednodušiť"): veľká fotka kresby,
// názov + [charakter], krátky text a „Diela z tohto dreva" (diela
// portfólia z tohto druhu; skryté, keď žiadne nie sú). Bez rozmerov,
// vlhkosti, ceny a skladu (SPEC §14).
//
// Adresa: /materialy/dub-bahenny (kľúč druhu, lib/species.ts).
// STARÁ adresa /materialy/107 (ID kusu zo starého katalógu, aj cez
// presmerovanie z /drevo/107) → trvalé presmerovanie (308) na druh.
// ============================================================

import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { notFound, permanentRedirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";
import { getSpecies, speciesKeyForWoodId } from "@/lib/species";
import { getWorks } from "@/lib/works";
import PageTitle from "@/components/ui/PageTitle";
import Photo from "@/components/ui/Photo";
import Arrow from "@/components/ui/Arrow";
import Note from "@/components/ui/Note";
import RevealGroup from "@/components/fx/RevealGroup";

// druhy dreva sa môžu pridať v admine → povoliť aj nepredvídané kľúče
export const dynamicParams = true;

type SpeciesText = { character: string; text: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; druh: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, druh } = await params;
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);
  const names: Record<string, string> = dict.labels.species;
  const { list } = await getSpecies(lang, names);
  const s = list.find((x) => x.key === druh);
  const m = dict.meta.materials;
  if (!s) return pageMetadata({ lang, path: "/materialy", title: m.title, description: m.description });
  const name = s.name;
  return pageMetadata({
    lang,
    path: `/materialy/${s.key}`,
    title: `${name} — ${m.title}`,
    description: m.description,
    image: s.sample ? null : s.img,
  });
}

export default async function SpeciesPage({ params }: { params: Promise<{ lang: string; druh: string }> }) {
  const { lang: rawLang, druh } = await params;
  const lang = langOrNotFound(rawLang);

  // stará číselná adresa → kľúč druhu
  if (/^[1-9]\d{0,8}$/.test(druh)) {
    const key = await speciesKeyForWoodId(Number(druh));
    if (!key) notFound();
    permanentRedirect(`/${lang}/materialy/${key}`);
  }
  // kľúč len z malých písmen, číslic a pomlčiek (nedôverujeme URL)
  if (!/^[a-z0-9-]{1,60}$/.test(druh)) notFound();

  const dict = await getDictionary(lang);
  const t = dict.materials;
  const names: Record<string, string> = dict.labels.species;
  const back = (
    <Link
      href={`/${lang}/materialy`}
      className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
    >
      <Arrow dir="left" />
      {t.all}
    </Link>
  );

  const [{ list, failed }, { works }] = await Promise.all([
    getSpecies(lang, names),
    getWorks(dict.scenes.worksPiece, lang),
  ]);
  if (failed) {
    return (
      <section className="flex flex-col gap-8 px-gutter pt-[calc(var(--nav-h)+4rem)] pb-section">
        <Note>{t.dbDown}</Note>
        {back}
      </section>
    );
  }
  const species = list.find((s) => s.key === druh);
  if (!species) notFound();

  const name = species.name;
  // [charakter] a popis: najprv z admina, inak zástupný text zo slovníka
  const dictText = (t.species as Record<string, SpeciesText>)[species.key];
  const character = species.character || dictText?.character || null;
  const body = species.text || dictText?.text || t.textPlaceholder;
  // text z admina bez prekladu je slovenský → lang="sk" (čítačka, spellcheck)
  const bodyLang = species.text && species.textLang !== lang ? species.textLang : undefined;
  const fromWood = works.filter((w) => w.speciesKey === species.key && w.id !== null).slice(0, 4);

  return (
    <>
      <PageTitle text={name} label={character || dict.ui.soon} />
      <section className="px-gutter pt-12 md:pt-16">
        <Photo
          src={species.img}
          alt={t.photoAlt.replace("{name}", name)}
          soonLabel={dict.ui.soon}
          sampleLabel={species.sample ? dict.scenes.sample : undefined}
          aspect="3 / 2"
          sizes="100vw"
          priority
        />
        <div className="mt-12 grid gap-8 md:mt-16 md:grid-cols-12">
          <div className="md:col-span-3">{back}</div>
          <p lang={bodyLang} className="max-w-[60ch] text-lead md:col-span-7 md:col-start-5">
            {body}
          </p>
        </div>
      </section>

      {fromWood.length > 0 && (
        <section aria-labelledby="from-wood" className="px-gutter pt-section">
          <h2 id="from-wood" className="mb-10 text-headline font-medium">
            {t.worksFrom}
          </h2>
          <RevealGroup className="grid gap-x-gutter gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {fromWood.map((w) => (
              <Link key={w.id} href={`/${lang}/portfolio/${w.id}`} data-reveal-item className="swatch block">
                <Photo
                  src={w.img}
                  alt={w.name}
                  soonLabel={dict.ui.soon}
                  sampleLabel={w.sample ? dict.scenes.sample : undefined}
                  tone={w.tone}
                  aspect="4 / 5"
                  sizes="(min-width: 1024px) 23vw, (min-width: 640px) 47vw, 100vw"
                />
                <span className="mt-3 block text-label">{w.name}</span>
              </Link>
            ))}
          </RevealGroup>
        </section>
      )}
      <div className="pb-section" />
    </>
  );
}
