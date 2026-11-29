import { getDictionary } from "@/lib/i18n";
import { getProducts } from "@/lib/db";
import ProductsClient from "./ProductsClient";
import { langOrNotFound } from "@/lib/lang";
import { publicProducts } from "@/lib/publicData";

export default async function ProductsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [allProducts, dict] = await Promise.all([getProducts(), getDictionary(lang)]);
  // Bez ceny/SKU/skladu: props klientskeho komponentu sa zapisujú do HTML,
  // takže by tam ceny ostali, aj keď sa nevykreslia (pozri lib/publicData.ts).
  const products = publicProducts(allProducts);
  return (
    <ProductsClient
      products={products}
      t={dict.products}
      labels={{ categories: dict.labels.productCategories, view: dict.labels.view }}
      lang={lang}
    />
  );
}
