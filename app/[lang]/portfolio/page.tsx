import { getDictionary } from "@/lib/i18n";
import { langOrNotFound } from "@/lib/lang";
import { getPortfolioItems, getProducts } from "@/lib/db";
import { publicProducts } from "@/lib/publicData";
import KolekciaClient from "./KolekciaClient";
import ProductsClient from "../products/ProductsClient";

// ============================================================
// /[lang]/portfolio — spojená stránka diel (predtým /kolekcia a /products)
// ============================================================
// DOČASNÉ RIEŠENIE (fáza 1): dáta sú zatiaľ v dvoch tabuľkách —
// portfolio_items (realizácie) a products (výrobky, napr. perá). Ich ID
// sa prekrývajú, preto ešte nemôžu mať spoločný detail /portfolio/[id].
// Rozhodnutie Filipa: zlúčenie do jednej tabuľky príde vo fáze 4
// (migrácia DB so zálohou); dovtedy sú tu oba zoznamy pod sebou a detail
// výrobku ostáva na pôvodnej adrese /products/[id].
// Vzhľad stránky sa navrhne spolu s Filipom vo fáze 3.
// ============================================================

export default async function PortfolioPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [items, allProducts, dict] = await Promise.all([
    getPortfolioItems(),
    getProducts(),
    getDictionary(lang),
  ]);
  // Bez ceny/SKU — props klientskych komponentov idú do HTML (lib/publicData.ts).
  const products = publicProducts(allProducts);

  return (
    <>
      <KolekciaClient items={items} t={dict.kolekcia} speciesLabels={dict.labels.species} />
      {products.length > 0 && (
        <ProductsClient
          products={products}
          t={dict.products}
          labels={{ categories: dict.labels.productCategories, view: dict.labels.view }}
          lang={lang}
        />
      )}
    </>
  );
}
