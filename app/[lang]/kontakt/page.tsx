// ============================================================
// app/[lang]/kontakt/page.tsx — KONTAKT (fáza 3)
// ============================================================
// Filip 2026-12-01: celá scéna „Napíš mi." z domovskej stránky
// (components/home/HomeContact, variant „page" → nadpis je h1):
// obrie rozdelené písmo, riadok s e-mailom a tlačidlom Kopírovať,
// [Slovensko]. Pohyb ako na domove (full: slová prídu zboku podľa
// scrollu, e-mail sa vynorí; lite: prelínanie; reduced: nič).
//
// Len e-mail a krajina (SPEC §4, §14):
//  - žiadny formulár (bez neho netreba ukladať správy ani riešiť spam),
//  - žiadny telefón (Filip je fyzická osoba, web indexuje Google),
//  - žiadna ponuka zákaziek — kontakt je na otázky, nie na objednávky.
// ============================================================

import { getDictionary } from "@/lib/i18n";
import type { Metadata } from "next";
import { langOrNotFound } from "@/lib/lang";
import { pageMetadata } from "@/lib/seo";
import HomeContact from "@/components/home/HomeContact";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOrNotFound((await params).lang);
  const m = (await getDictionary(lang)).meta;
  return pageMetadata({ lang, path: "/kontakt", title: m.contact.title, description: m.contact.description });
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts)
  const lang = langOrNotFound(rawLang);
  const s = (await getDictionary(lang)).scenes;
  // len potrebné texty — props klientskeho komponentu idú do HTML
  // (celý dict.scenes by tam zapísal aj texty iných scén)
  const t = {
    contactLine1: s.contactLine1,
    contactLine2: s.contactLine2,
    contactNote: s.contactNote,
    contactEmail: s.contactEmail,
    copy: s.copy,
    copied: s.copied,
    copyFailed: s.copyFailed,
    heroPlace: s.heroPlace,
  };
  return <HomeContact t={t} id="kontakt" variant="page" />;
}
