import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";

// ============================================================
// /[lang]/kontakt — kontakt na všeobecné otázky
// ============================================================
// Len e-mail a krajina (SPEC §4, §14):
//  - žiadny formulár (mimo rozsahu; bez neho netreba riešiť ukladanie
//    správ ani ochranu pred spamom),
//  - žiadny telefón (rozhodnutie 2026-11-29: Filip je fyzická osoba,
//    web indexuje Google),
//  - žiadna ponuka zákaziek — kontakt je na otázky, nie na objednávky.
// Rozloženie je dočasné (dizajn vo fáze 3, spolu s Filipom).
// ============================================================

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const t = (await getDictionary(lang)).contact;

  return (
    <div className="min-h-screen bg-[#0D1321] px-6 pb-24 pt-32 text-[#FFEDDF]">
      <div className="mx-auto max-w-3xl">
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFEDDF]/40">{t.badge}</p>
        <h1 className="mb-6 font-display text-4xl font-bold leading-[1.15] md:text-5xl">{t.title}</h1>
        <p className="mb-12 text-base leading-relaxed text-[#FFEDDF]/70">{t.intro}</p>
        <dl className="space-y-6 border-t border-[#FFEDDF]/10 pt-8">
          <div>
            <dt className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFEDDF]/40">{t.emailLabel}</dt>
            <dd>
              <a href="mailto:info@beliwood.sk" className="text-lg underline underline-offset-4">
                info@beliwood.sk
              </a>
            </dd>
          </div>
          <div>
            <dt className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFEDDF]/40">{t.regionLabel}</dt>
            <dd className="text-lg">{t.region}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
