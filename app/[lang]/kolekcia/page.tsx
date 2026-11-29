import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";
import { getPortfolioItems } from "@/lib/db";
import KolekciaClient from "./KolekciaClient";

export default async function KolekciaPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [items, dict] = await Promise.all([getPortfolioItems(), getDictionary(lang)]);
  return <KolekciaClient items={items} t={dict.kolekcia} speciesLabels={dict.labels.species} />;
}
