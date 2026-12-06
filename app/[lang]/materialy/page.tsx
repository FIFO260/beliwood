// ============================================================
// app/[lang]/materialy/page.tsx — MATERIÁLY: mriežka vzoriek dreva
// ============================================================
// Filip 2026-12-01: veľké štvorcové vzorky kresby v 2–3 stĺpcoch,
// pod nimi názov druhu a [charakter]; pri hoveri sa kresba jemne
// priblíži (len full + myš, globals.css → .swatch). Klik → detail druhu.
//
// Predtým tu bol katalóg starého obchodu (hrúbka, vlhkosť, cena,
// sklad, „na objednávku"). Z tabuľky wood_products teraz berieme len
// názov druhu a fotku (lib/species.ts) — web nič nepredáva (SPEC §14).
// Charakter a popis druhu sú v slovníkoch (zatiaľ zástupné texty,
// zoznam v docs/plans/faza-3.md).
// ============================================================

import Link from "next/link";
import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata } from "@/lib/seo";
import { getSpecies } from "@/lib/species";
import { plural } from "@/lib/plural";
import PageTitle from "@/components/ui/PageTitle";
import Photo from "@/components/ui/Photo";
import Note from "@/components/ui/Note";
import RevealGroup from "@/components/fx/RevealGroup";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "/materialy", title: m.materials.title, description: m.materials.description });
}

type SpeciesText = { character: string; text: string };

export default async function MaterialsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);
  const t = dict.materials;
  const names: Record<string, string> = dict.labels.species;
  const texts = t.species as Record<string, SpeciesText>;

  const { list, failed } = await getSpecies(lang, names);

  return (
    <>
      <PageTitle text={t.title} label={failed ? undefined : plural(t.count, list.length, lang)} />
      <section aria-label={t.title} className="px-gutter pt-16 pb-section md:pt-24">
        {failed ? (
          <Note>{t.dbDown}</Note>
        ) : list.length === 0 ? (
          <Note>{t.none}</Note>
        ) : (
          // RevealGroup: vzorky sa pri príchode jemne zjavia (full/lite)
          <RevealGroup className="grid gap-x-gutter gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => {
              const name = s.name;
              // [charakter]: najprv z admina, inak zástupný text zo slovníka
              const character = s.character || texts[s.key]?.character;
              return (
                <Link key={s.key} href={`/${lang}/materialy/${s.key}`} data-reveal-item className="swatch group block">
                  <Photo
                    src={s.img}
                    alt={t.photoAlt.replace("{name}", name)}
                    soonLabel={dict.ui.soon}
                    sampleLabel={s.sample ? dict.scenes.sample : undefined}
                    aspect="1 / 1"
                    sizes="(min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw"
                  />
                  <span className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="text-headline font-medium">{name}</span>
                    <span className="text-label text-muted">[{character || dict.ui.soon}]</span>
                  </span>
                </Link>
              );
            })}
          </RevealGroup>
        )}
      </section>
    </>
  );
}
