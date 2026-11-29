import { getDictionary } from "@/lib/i18n";
import { getProducts, getWoodProducts, getHomepageSettings } from "@/lib/db";
import HomeClient from "@/components/HomeClient";
import { langOrNotFound } from "@/lib/lang";
import { publicProducts, publicWoodList } from "@/lib/publicData";

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [products, woodProducts, dict, settings] = await Promise.all([
    getProducts(),
    getWoodProducts(),
    getDictionary(lang),
    getHomepageSettings(),
  ]);
  // Klientovi posielame len to, čo smie byť v HTML (props sa do neho zapisujú):
  //  - produkty a drevo bez ceny/SKU/skladu (lib/publicData.ts),
  //  - nastavenia bez `stats` — vymyslené počítadlá (10+/5/100 %/200+) sa
  //    už nezobrazujú a nemajú byť ani v zdrojovom kóde stránky.
  //    Stĺpec v DB ostáva (SPEC: stĺpce zatiaľ nemazať).
  return (
    <HomeClient
      products={publicProducts(products)}
      woodProducts={publicWoodList(woodProducts)}
      dict={dict}
      lang={lang}
      settings={{ ...settings, stats: [] }}
    />
  );
}
