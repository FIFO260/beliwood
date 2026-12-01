"use client";

import Image from "next/image";
import { isSample } from "@/lib/devSamples";
import Link from "next/link";
import { useCartStore } from "@/store/cartStore";
import { SALES_ENABLED } from "@/lib/features";
import { woodToProduct, type WoodProduct } from "@/lib/wood";

export interface WoodCardT {
  naturalEdge: string;
  onOrder: string;
  perPiece: string;
  addToCart: string;
  inquire: string;
  specThickness: string;
  specWidth: string;
  specLength: string;
  specMoisture: string;
  specSurface: string;
  speciesLabels: Record<string, string>;
  stateLabels: Record<string, string>;
  surfaceLabels: Record<string, string>;
  viewDetail: string;
  viewLabel: string;
  /** štítok ukážkovej fotky (len vývoj) */
  sample: string;
}

interface Props {
  wood: WoodProduct;
  t: WoodCardT;
  lang: string;
}

const stateColors: Record<string, string> = {
  "Sušené v sušičke": "bg-fg text-canvas",
  Vzduchosuché: "bg-canvas text-muted",
  Čerstvé: "bg-canvas/70 text-fg",
};

export default function WoodCard({ wood, t, lang }: Props) {
  const { addItem, openCart } = useCartStore();
  const href = `/${lang}/materialy/${wood.id}`;

  const handleAdd = () => {
    addItem(woodToProduct(wood));
    openCart();
  };

  return (
    <div
      className={`group flex flex-col border border-line bg-surface transition-[transform,opacity,border-color,background-color] duration-500 hover:-translate-y-1 hover:border-line ${SALES_ENABLED && !wood.inStock ? "opacity-70" : ""}`}
    >
      {/* Image — klik na detail */}
      <Link
        href={href}
        aria-label={wood.label}
        className="card-shine relative aspect-[16/10] overflow-hidden bg-surface block"
        data-cursor="view"
        data-cursor-label={t.viewLabel}
      >
        <Image
          src={wood.img}
          alt=""
          fill
          className="object-cover transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
          {/* ukážková vzorka (len vývoj) — nie Filipova fotka */}
          {isSample(wood.img) && (
            <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs text-on-photo backdrop-blur-md">[{t.sample}]</span>
          )}
          <span className="bg-canvas/80 text-fg text-xs font-semibold px-2.5 py-1 tracking-wide">
            {t.speciesLabels[wood.species] ?? wood.species}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 ${stateColors[wood.state] ?? ""}`}>
            {t.stateLabels[wood.state] ?? wood.state}
          </span>
          {wood.naturalEdge && (
            <span className="bg-surface/70 text-fg text-xs px-2.5 py-1">
              {t.naturalEdge}
            </span>
          )}
        </div>
        {/* „Na objednávku" = informácia o sklade → len pri predaji. */}
        {SALES_ENABLED && !wood.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/40">
            <span className="bg-fg text-canvas text-xs font-semibold px-3 py-1.5 tracking-widest uppercase">
              {t.onOrder}
            </span>
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-semibold text-fg text-base mb-3 leading-snug">
          <Link href={href} className="transition-surface hover:text-muted">
            {wood.label}
          </Link>
        </h3>

        {/* Specs grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-4">
          <Spec label={t.specThickness} value={`${wood.thickness / 10} cm`} />
          <Spec label={t.specWidth} value={`${wood.width / 10} cm`} />
          <Spec label={t.specLength} value={`${(wood.length / 1000).toFixed(1).replace(".", ",")} m`} />
          <Spec label={t.specMoisture} value={`${wood.moisture} %`} />
          <Spec label={t.specSurface} value={t.surfaceLabels[wood.surface] ?? wood.surface} className="col-span-2" />
        </div>

        <Link href={href} className="text-muted text-xs leading-relaxed mb-3 line-clamp-2 block hover:text-canvas transition-surface">
          {wood.description}
        </Link>

        <Link
          href={href}
          className="link-line mb-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-fg"
        >
          {t.viewDetail} →
        </Link>

        {/* Cena za kus + košík — len pri zapnutom predaji (lib/features.ts). */}
        {SALES_ENABLED && (
        <div className="mt-auto flex items-center justify-between gap-3">
          <div>
            <span className="text-2xl font-bold text-fg">{wood.price} €</span>
            <span className="text-muted text-xs ml-1">{t.perPiece}</span>
          </div>
          <button
            onClick={handleAdd}
            disabled={!wood.inStock}
            className="bg-fg text-canvas text-xs font-semibold px-4 py-2.5 hover:bg-accent-text hover:text-canvas transition-surface disabled:opacity-40 disabled:cursor-not-allowed tracking-wide uppercase"
          >
            {wood.inStock ? t.addToCart : t.inquire}
          </button>
        </div>
        )}
      </div>
    </div>
  );
}

function Spec({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <p className="text-muted text-[10px] font-semibold tracking-widest uppercase leading-none mb-0.5">{label}</p>
      <p className="text-fg text-xs font-medium">{value}</p>
    </div>
  );
}
