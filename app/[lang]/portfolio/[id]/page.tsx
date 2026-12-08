// ============================================================
// app/[lang]/portfolio/[id]/page.tsx — DETAIL DIELA (fáza 3)
// ============================================================
// Filip 2026-12-01:
//  - prvá fotka cez celú obrazovku v zaoblenom ráme (ako hero na
//    domove), sklenená karta: názov + [Drevo] [Rok] [Rozmery] [Kategória],
//  - pod tým krátky text a ďalšie fotky veľké pod sebou (prvá cez celú
//    šírku, potom po dvoch) — galéria príde s adminom vo fáze 4,
//  - na konci malý odkaz „← Predošlé" a obrie „Ďalšie dielo" s malou
//    fotkou, ktorá sleduje kurzor (len full + myš).
// Mobil: rám 4 : 5 namiesto celej obrazovky, karta ostáva na fotke.
//
// ID v adrese: „12" = dielo (portfolio_items), „v10" = výrobok zo
// starej tabuľky products (lib/works.ts). Neplatné / neexistujúce ID
// → 404. Výpadok databázy → pokojná poznámka (nie 404, nie 500).
// Bez ceny, skladu a objednávky (SPEC §14).
// ============================================================

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { pageMetadata, clip, jsonLd, SITE_URL } from "@/lib/seo";
import { authorName } from "@/lib/author";
import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";
import { getWorkDetail, newIdForLegacy, parseId, type Work } from "@/lib/works";
import Photo from "@/components/ui/Photo";
import GlassCard from "@/components/ui/GlassCard";
import Arrow from "@/components/ui/Arrow";
import Note from "@/components/ui/Note";
import CursorPreview from "@/components/fx/CursorPreview";
import WorkMotion from "@/components/work/WorkMotion";
import { detailIsPortrait, frameRatios } from "@/lib/photoFrame";
import { fitGiant } from "@/components/ui/fitGiant";

// Koreňový layout má dynamicParams = false (neznámy jazyk → 404).
// ID diel vopred nepoznáme → táto stránka ich musí povoliť.
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id: rawId } = await params;
  const lang = langOrNotFound(rawLang);
  const dict = await getDictionary(lang);
  const id = parseId(rawId);
  const { detail } = id ? await getWorkDetail(id, dict.scenes.worksPiece, lang) : { detail: null };
  // neexistujúce dielo: stránka aj tak vráti 404 — tu len všeobecný titulok
  if (!detail) return pageMetadata({ lang, path: "/portfolio", title: dict.meta.portfolio.title, description: dict.meta.portfolio.description });
  const w = detail.work;
  return pageMetadata({
    lang,
    path: `/portfolio/${w.id}`,
    title: w.name,
    // popis diela z DB, inak všeobecný popis portfólia (bez mena autora)
    description: w.description ? clip(w.description) : dict.meta.portfolio.description,
    image: w.sample ? null : w.img,
  });
}

export default async function WorkPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: rawLang, id: rawId } = await params;
  const lang = langOrNotFound(rawLang);
  // nedôverujeme URL: len „12" alebo „v10"
  const id = parseId(rawId);
  if (!id) notFound();
  const dict = await getDictionary(lang);
  const t = dict.work;

  const { failed, detail } = await getWorkDetail(id, dict.scenes.worksPiece, lang);
  if (failed) {
    return (
      <section className="px-gutter pt-[calc(var(--nav-h)+4rem)] pb-section">
        <Note>{t.dbDown}</Note>
        <BackLink href={`/${lang}/portfolio`} label={t.back} />
      </section>
    );
  }
  if (!detail) {
    // stará adresa /portfolio/v10 (výrobok z čias dvoch tabuliek) → trvalé
    // presmerovanie (308) na nové ID diela
    const nid = id.startsWith("v") ? await newIdForLegacy(id) : null;
    if (nid) permanentRedirect(`/${lang}/portfolio/${nid}`);
    notFound();
  }
  const { work, prev, next } = detail;

  // Riadky karty: len vyplnené údaje (nič si nevymýšľame)
  const rows = (
    [
      [t.wood, work.wood],
      [t.year, work.year],
      [t.dimensions, work.dimensions],
      [t.category, dict.portfolio[work.group]],
    ] as [string, string | number | null][]
  ).filter(([, v]) => v !== null);

  const [first, ...more] = work.photos.length ? work.photos : [null];
  // prvá fotka na výšku/štvorec → rám na výšku + karta vedľa (viď nižšie)
  const f0 = work.frames[0] ?? null;
  const portrait = !!f0 && detailIsPortrait(f0);
  const firstRatio = f0 ? frameRatios(f0, "detail").desktop : 4 / 5;
  const alt = (n: number) => t.photoAlt.replace("{name}", work.name).replace("{n}", String(n));

  // Štruktúrované dáta pre vyhľadávače: dielo (VisualArtwork).
  // ŽIADNE offers / price (SPEC §14) a autor (creator) LEN po potvrdení
  // súhlasu s menom (lib/author.ts) — dovtedy pole chýba úplne.
  const author = authorName();
  const ld = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: work.name,
    url: `${SITE_URL}/${lang}/portfolio/${work.id}`,
    inLanguage: lang,
    ...(work.wood ? { artMedium: work.wood } : {}),
    ...(work.year ? { dateCreated: String(work.year) } : {}),
    ...(work.img && !work.sample ? { image: work.img } : {}),
    ...(work.description ? { description: work.description } : {}),
    ...(author ? { creator: { "@type": "Person", name: author } } : {}),
  };

  return (
    <WorkMotion>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <article>
        {/* ── 1) prvá fotka + karta s údajmi ───────────────────── */}
        {/* Tvar rámu určuje fotka (lib/photoFrame.ts): na výšku → rám na
            výšku (najviac 85svh) a karta VEDĽA nej na počítači; na šírku →
            široký rám cez celú obrazovku a sklenená karta na fotke. */}
        {/* NA VÝŠKU na počítači (Filip 2026-12-08): obsah začína POD
            fixnou lištou (--nav-h + medzera), aby pilulky neprekrývali fotku
            ani nadpis; vľavo fotka (najviac 85svh a vždy celá pod lištou,
            pri dlhom texte sa drží na mieste), vpravo veľký názov, údaje,
            popis a odkazy zvislo vycentrované voči fotke. */}
        <section
          className={
            portrait ? "p-2 md:px-gutter md:pt-[calc(var(--nav-h)+1rem)] md:pb-10" : "p-2 md:p-3"
          }
        >
          <div
            className={
              portrait
                ? "relative [--portrait-h:min(85svh,calc(100svh-var(--nav-h)-3rem))] md:flex md:items-start md:justify-center md:gap-[calc(var(--gutter)*3)]"
                : "relative"
            }
          >
            {/* data-hero-photo: navigácia nad fotkou prepne na svetlý text */}
            <div
              data-hero-photo
              style={portrait ? { aspectRatio: `${firstRatio}` } : undefined}
              className={
                portrait
                  ? "relative w-full shrink-0 overflow-hidden rounded-xl md:sticky md:top-[calc(var(--nav-h)+1rem)] md:h-[var(--portrait-h)] md:w-auto"
                  : "relative aspect-[4/5] overflow-hidden rounded-xl md:aspect-auto md:h-[calc(100svh-1.5rem)] md:min-h-[560px]"
              }
            >
              <Photo
                src={first}
                alt={first ? alt(1) : dict.scenes.heroPhotoAlt}
                soonLabel={dict.ui.soon}
                tone={work.tone}
                place="detail"
                frame={work.frames[0] ?? null}
                sizes="100vw"
                priority
                labelPlacement="top"
                rounded={false}
                className="h-full w-full"
              />
              {!portrait && (
                <GlassCard
                  data-work-enter
                  titleAs="h1"
                  label={t.cardLabel}
                  title={work.name}
                  titleLang={work.nameLang !== lang ? work.nameLang : undefined}
                  sampleLabel={work.sample ? dict.scenes.sample : undefined}
                  rows={rows}
                  soonLabel={dict.ui.soon}
                  className="absolute inset-x-3 bottom-3 md:inset-x-auto md:bottom-[7%] md:left-[4%] md:w-[min(24rem,34vw)]"
                />
              )}
            </div>
            {portrait && (
              // telefón: wrapper je „contents" → karta je sklo na spodku fotky;
              // počítač: stĺpec vedľa fotky, zvislo na stred jej výšky
              <div className="contents md:flex md:min-h-[var(--portrait-h)] md:min-w-0 md:max-w-[44rem] md:flex-1 md:flex-col md:justify-center">
                <GlassCard
                  beside
                  data-work-enter
                  titleAs="h1"
                  label={t.cardLabel}
                  title={work.name}
                  titleLang={work.nameLang !== lang ? work.nameLang : undefined}
                  sampleLabel={work.sample ? dict.scenes.sample : undefined}
                  rows={rows}
                  soonLabel={dict.ui.soon}
                  className="absolute inset-x-3 bottom-3 md:static md:w-full"
                >
                  {/* popis a odkazy len na počítači; na telefóne ostáva popis
                      v sekcii pod fotkou (karta na fotke má len údaje) */}
                  <div className="hidden md:block">
                    {work.description && (
                      <p
                        lang={work.descriptionLang !== lang ? work.descriptionLang : undefined}
                        className="mt-10 max-w-[56ch] text-body"
                      >
                        {work.description}
                      </p>
                    )}
                    <div className="mt-10 flex flex-wrap items-center gap-3">
                      <BackLink href={`/${lang}/portfolio`} label={t.back} />
                      {next && (
                        <Link
                          href={`/${lang}/portfolio/${next.id}`}
                          className="inline-flex h-fit w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg"
                        >
                          {t.next}
                          <Arrow />
                        </Link>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </div>
            )}
          </div>
        </section>

        {/* ── 2) text + ďalšie fotky ──────────────────────────── */}
        <section className={`px-gutter pt-16 ${portrait ? "md:pt-8" : "md:pt-24"}`}>
          <div className="grid gap-8 md:grid-cols-12">
            <BackLink
              href={`/${lang}/portfolio`}
              label={t.back}
              className={portrait ? "md:hidden" : "md:col-span-3"}
            />
            {work.description && (
              <p
                data-work-enter
                lang={work.descriptionLang !== lang ? work.descriptionLang : undefined}
                className={`max-w-[60ch] text-lead md:col-span-7 md:col-start-5 ${portrait ? "md:hidden" : ""}`}
              >
                {work.description}
              </p>
            )}
          </div>
          {more.length > 0 && (
            <div className="mt-16 grid gap-3 md:mt-24 md:grid-cols-2 md:gap-gutter">
              {more.map((src, i) => {
                const frame = work.frames[i + 1] ?? null;
                // prvá z ďalších fotiek cez celú šírku LEN keď je na šírku
                // (fotka na výšku, napr. pero, by bola obrovská); tvar rámu
                // určuje fotka (lib/photoFrame.ts)
                const wide = i === 0 && !!frame && frame.width / frame.height >= 1.2;
                return (
                <div key={src} data-work-photo className={wide ? "md:col-span-2" : ""}>
                  <Photo
                    src={src}
                    alt={alt(i + 2)}
                    soonLabel={dict.ui.soon}
                    tone={work.tone}
                    aspect={wide ? "3 / 2" : "4 / 5"}
                    place="gallery"
                    frame={frame}
                    sizes={wide ? "100vw" : "(min-width: 768px) 50vw, 100vw"}
                  />
                </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── 3) predošlé / ďalšie dielo ──────────────────────── */}
        {next && <NextWork lang={lang} prev={prev} next={next} prevLabel={t.prev} nextLabel={t.next} />}
      </article>
    </WorkMotion>
  );
}

function BackLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-fit w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-label text-fg transition-surface hover:border-fg ${className}`}
    >
      <Arrow dir="left" />
      {label}
    </Link>
  );
}

function NextWork({
  lang,
  prev,
  next,
  prevLabel,
  nextLabel,
}: {
  lang: string;
  prev: Work | null;
  next: Work;
  prevLabel: string;
  nextLabel: string;
}) {
  return (
    <nav aria-label={nextLabel} className="px-gutter pt-section pb-16">
      {prev && prev.id !== next.id && (
        <Link
          href={`/${lang}/portfolio/${prev.id}`}
          className="inline-flex items-center gap-2 text-label text-muted hover:text-fg"
        >
          <Arrow dir="left" />
          {prevLabel}: {prev.name}
        </Link>
      )}
      <CursorPreview img={next.img} frame={next.frames[0] ?? null} className="mt-10 border-t border-line pt-8">
        <Link href={`/${lang}/portfolio/${next.id}`} className="group block">
          <span className="flex items-center gap-2 text-label text-muted">
            [{nextLabel}]
          </span>
          <span className="mt-4 flex items-end justify-between gap-6">
            {/* veľkosť podľa najdlhšieho slova — bez delenia slov spojovníkom */}
            <span
              lang={next.nameLang !== lang ? next.nameLang : undefined}
              className="text-giant font-medium"
              style={{ fontSize: fitGiant(next.name) }}
            >
              {next.name}
            </span>
            {/* šípka v obale: posun pri hoveri (Arrow má vlastný inline transform) */}
            <span className="mb-[0.3em] shrink-0 text-headline transition-transform duration-300 group-hover:translate-x-2">
              <Arrow />
            </span>
          </span>
        </Link>
      </CursorPreview>
    </nav>
  );
}
