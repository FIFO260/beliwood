import { getDictionary } from "@/lib/i18n";
import { getProducts } from "@/lib/db";
import ProductDetailClient from "./ProductDetailClient";
import { notFound } from "next/navigation";

// Prepisuje `dynamicParams = false` z app/[lang]/layout.tsx: ID produktov nie sú
// vopred známe (generateStaticParams tu nie je), takže ich musíme povoliť
// renderovať na požiadanie. Neexistujúce ID rieši notFound() nižšie.
export const dynamicParams = true;
import { langOrNotFound } from "@/lib/lang";
import { publicProducts } from "@/lib/publicData";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  // neznámy jazyk → 404 (pozri lib/lang.ts, prečo nie fallback na sk)
  const lang = langOrNotFound(rawLang);
  const [allProducts, dict] = await Promise.all([getProducts(), getDictionary(lang)]);
  // Bez ceny/SKU/skladu: props klientskeho komponentu sa zapisujú do HTML,
  // takže by tam ceny ostali, aj keď sa nevykreslia (pozri lib/publicData.ts).
  const products = publicProducts(allProducts);
  // Number() namiesto parseInt(): parseInt("12abc") vráti 12, takže by
  // aj nezmyselná adresa ukázala produkt č. 12. Number("12abc") je NaN.
  const product = products.find((p) => p.id === Number(id));
  // Neexistujúci produkt → 404, nie prázdna stránka so stavom 200.
  if (!product) notFound();
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);

  return (
    <ProductDetailClient
      product={product}
      related={related}
      t={dict.detail}
      categoryLabels={dict.labels.productCategories}
      lang={lang}
    />
  );
}
