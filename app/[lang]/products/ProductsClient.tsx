"use client";

import { countWord } from "@/lib/plural";
import { useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import PageHeader from "@/components/PageHeader";
import type { Product, Category } from "@/lib/products";

interface ProductsT {
  badge: string;
  title: string;
  sub: string;
  all: string;
  catFurniture: string;
  catAccessories: string;
  catKitchen: string;
  count1: string;
  count2: string;
  count5: string;
  addToCart: string;
}

export default function ProductsClient({
  products,
  t,
  labels,
  lang,
}: {
  products: Product[];
  t: ProductsT;
  labels: { categories: Record<string, string>; view: string };
  lang: string;
}) {
  const categories: { label: string; value: "all" | Category }[] = [
    { label: t.all, value: "all" },
    { label: t.catFurniture, value: "nábytok" },
    { label: t.catAccessories, value: "doplnky" },
    { label: t.catKitchen, value: "kuchyňa" },
  ];

  const [active, setActive] = useState<"all" | Category>("all");

  const filtered =
    active === "all" ? products : products.filter((p) => p.category === active);

  // Tvar slova podľa počtu a jazyka (pozri lib/plural.ts — prečo nie n<5).
  const countLabel = (n: number) => countWord(n, lang, t);

  return (
    <>
      <PageHeader badge={t.badge} title={t.title} sub={t.sub} />

      <div className="border-b border-line bg-canvas">
        <div className="max-w-[96rem] mx-auto px-6 flex gap-2 overflow-x-auto py-4">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActive(cat.value)}
              className={`flex-shrink-0 px-5 py-2 text-sm font-medium transition-[transform,opacity,border-color,background-color] duration-300 active:scale-95 ${
                active === cat.value
                  ? "bg-fg text-canvas"
                  : "bg-surface border border-line text-muted hover:border-fg hover:text-canvas"
              }`}
            >
              {cat.label}
            </button>
          ))}
          <span className="ml-auto flex-shrink-0 self-center text-xs text-muted">
            {filtered.length} {countLabel(filtered.length)}
          </span>
        </div>
      </div>

      <ProductGrid products={filtered} addToCartLabel={t.addToCart} labels={labels} />
    </>
  );
}
