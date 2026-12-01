// ============================================================
// components/ui/Photo.tsx — rám fotky (alebo zástupná plocha [čoskoro])
// ============================================================
// Každá fotka na webe ide cez tento komponent, aby sa správala rovnako:
//  - pevný pomer strán (aspect) → pri načítaní sa nič neposúva (CLS),
//  - pod fotkou je plocha vo farbe diela (--tone), takže počas načítania
//    nie je biela diera, ale tón dreva,
//  - ostré rohy, žiadny tieň (DESIGN.md → Shapes, No Shadow Rule).
//
// ZÁSTUPNÁ PLOCHA: keď fotka chýba (src = null), ukáže sa rovná plocha
// v tmavom odtieni tónu s malým štítkom [čoskoro]. Zámerne bez textúry —
// nikto si ju nesmie pomýliť so skutočnou fotkou (DESIGN.md).
//
// Server komponent (žiadny "use client") — fotky sú v HTML hneď.
// Do `children` sa dá vložiť prekrytie, napr. <StirCanvas>.
// ============================================================

import Image from "next/image";

interface PhotoProps {
  src: string | null;
  alt: string;
  /** text štítku pre zástupnú plochu, napr. „čoskoro" (bez zátvoriek) */
  soonLabel: string;
  /** CSS pomer strán, napr. "4 / 5"; bez neho rám vyplní rodiča */
  aspect?: string;
  /** farba diela; null → globálny akcent */
  tone?: string | null;
  /** next/image `sizes` — aká široká bude fotka na obrazovke */
  sizes: string;
  /** najdôležitejšia fotka stránky (LCP) → načítať hneď */
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
}

export default function Photo({
  src,
  alt,
  soonLabel,
  aspect,
  tone,
  sizes,
  priority = false,
  className = "",
  imgClassName = "",
  children,
}: PhotoProps) {
  const style: React.CSSProperties = {
    ...(aspect ? { aspectRatio: aspect } : {}),
    // tón diela prepíše --tone len pre tento rám a jeho obsah
    ...(tone ? ({ "--tone": tone } as React.CSSProperties) : {}),
  };

  return (
    <figure
      className={`relative overflow-hidden ${className}`}
      style={style}
      // plocha pod fotkou: tón diela stlmený do tmavého povrchu
      data-photo
    >
      <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--tone)_22%,var(--surface))]" aria-hidden />
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover ${imgClassName}`}
        />
      ) : (
        // Zástupná plocha: rola img + popis, aby čítačka vedela, že tu
        // fotka bude (a nie že chýba omylom).
        <div role="img" aria-label={alt} className="absolute inset-0">
          <span className="absolute bottom-3 left-3 text-label text-muted md:bottom-4 md:left-4">
            [{soonLabel}]
          </span>
        </div>
      )}
      {children}
    </figure>
  );
}
