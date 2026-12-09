// ============================================================
// components/ui/Photo.tsx — rám fotky (alebo zástupná plocha [čoskoro])
// ============================================================
// Každá fotka na webe ide cez tento komponent, aby sa správala rovnako:
//  - pevný pomer strán (aspect) → pri načítaní sa nič neposúva (CLS),
//  - pod fotkou je plocha vo farbe diela (--tone), takže počas načítania
//    nie je biela diera, ale tón dreva,
//  - jemne zaoblené rohy (Filip 2026-12-01), žiadny tieň.
//
// ZÁSTUPNÁ PLOCHA: keď fotka chýba (src = null), ukáže sa rovná plocha
// v tmavom odtieni tónu s malým štítkom [čoskoro]. Zámerne bez textúry —
// nikto si ju nesmie pomýliť so skutočnou fotkou (DESIGN.md).
//
// Server komponent (žiadny "use client") — fotky sú v HTML hneď.
// Do `children` sa dá vložiť prekrytie (napr. štítok).
// ============================================================

import PhotoImage from "@/components/ui/PhotoImage";
import { FRAME_BACKGROUND, frameRatios, resolveFrame, usesPhotoShape, type FrameBackground, type PlaceId } from "@/lib/photoFrame";
import type { PhotoFrameMeta } from "@/lib/works";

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
  /** priorita sťahovania BEZ predbežného načítania (preload). Hero podľa
   *  témy (Filip 2026-12-08): fotiek je viac a vidno len jednu → všetky
   *  ostanú „lazy" (skrytá sa nestiahne) a viditeľná dostane „high".
   *  Postup odporúča dokumentácia next/image pre obrázky podľa témy. */
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
  imgClassName?: string;
  /** štítok [čoskoro]: "bottom" (predvolene), "top" (keď spodok prekrýva
   *  nadpis) alebo "none" (rodič ho vykreslí sám, napr. hero s orezom) */
  labelPlacement?: "bottom" | "top" | "none";
  /** zaoblenie rohov; predvolene jemné (rounded-lg). Hero dáva false —
   *  jeho rám je zaoblený sám a fotka ho vypĺňa celý. */
  rounded?: boolean;
  /** plocha pod fotkou: "tone" (predvolene, tón dreva) alebo "plain"
   *  (neutrálny povrch — napr. časová os, kde je fotka pred odhalením
   *  „tmavosivý blok") */
  surface?: "tone" | "plain";
  /** štítok ukážkovej fotky (len vývoj, lib/devSamples.ts), napr. „ukážka" */
  sampleLabel?: string;
  /** rámovanie fotky (lib/photoFrame.ts); bez neho vždy výrez (cover) */
  frame?: PhotoFrameMeta | null;
  /** kde sa fotka ukazuje — určuje pomer rámu pre výpočet (predvolene timeline) */
  place?: PlaceId;
  /** vlastný pomer rámu (šírka/výška), keď sa líši od PLACES (napr. tvary časovej osi) */
  ratio?: { phone: number; desktop: number };
  /** vynúti jedno zariadenie (len náhľady: admin a /dev/framing, kde šírku určuje kontajner, nie okno) */
  force?: "phone" | "desktop";
  /** pozadie pod celou fotkou; predvolene celostránková konštanta */
  background?: FrameBackground;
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
  fetchPriority,
  className = "",
  imgClassName = "",
  labelPlacement = "bottom",
  rounded = true,
  surface = "tone",
  sampleLabel,
  frame,
  place = "timeline",
  ratio,
  force,
  background = FRAME_BACKGROUND,
  children,
}: PhotoProps) {
  // Výpočet pre OBA breakpointy (server nevie šírku okna): telefón a md+.
  // Výsledok sa prenesie do tried `object-*` / `md:object-*`, takže sa
  // rozhodne v CSS podľa skutočnej šírky.
  const r = frame ? frameRatios(frame, place, ratio) : { phone: 4 / 3, desktop: 4 / 3 };
  const phone = frame ? resolveFrame(frame, place, force ? r[force] : r.phone) : null;
  const desk = frame ? resolveFrame(frame, place, force ? r[force] : r.desktop) : null;
  const fitClass = phone && desk
    ? `${phone.mode === "contain" ? "object-contain" : "object-cover"} ${
        desk.mode === "contain" ? "md:object-contain" : "md:object-cover"
      }`
    : "object-cover";
  const posStyle: React.CSSProperties | undefined = phone && desk
    ? ({ "--op-p": phone.objectPosition, "--op-d": desk.objectPosition } as React.CSSProperties)
    : undefined;
  const showBlur = background === "blur" && !!frame?.blur;

  // Tvar rámu podľa fotky (časová os, galéria, karta): vypočíta sa
  // z orientácie fotky a prebije pevný `aspect` od volajúceho.
  const adaptiveAspect = frame && usesPhotoShape(frame, place) ? `${r.phone}` : null;
  const style: React.CSSProperties = {
    ...(adaptiveAspect ?? aspect ? { aspectRatio: adaptiveAspect ?? aspect } : {}),
    // tón diela prepíše --tone len pre tento rám a jeho obsah
    ...(tone ? ({ "--tone": tone } as React.CSSProperties) : {}),
  };

  return (
    <figure
      className={`relative overflow-hidden ${rounded ? "rounded-lg" : ""} ${className}`}
      style={style}
      // plocha pod fotkou: tón diela stlmený do tmavého povrchu
      data-photo
    >
      <div
        className={`absolute inset-0 ${
          surface === "plain" ? "bg-surface" : "bg-[color-mix(in_srgb,var(--tone)_22%,var(--surface))]"
        }`}
        aria-hidden
      />
      {/* rozmazaná kópia fotky pod „celou fotkou" (len keď je režim contain
          na danom breakpointe). Je to malý STATICKÝ obrázok (~32 px, bez CSS
          blur filtra), takže nestojí nič ani na slabom telefóne a nie je to
          pohyb → platí vo všetkých profiloch (aj lite / reduced). */}
      {src && showBlur && phone && desk && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={frame!.blur!}
          alt=""
          aria-hidden
          className={`absolute inset-0 h-full w-full object-cover ${
            phone.mode === "contain" ? "block" : "hidden"
          } ${desk.mode === "contain" ? "md:block" : "md:hidden"}`}
        />
      )}
      {src ? (
        <PhotoImage
          src={src}
          alt={alt}
          blur={frame?.blur ?? null}
          fill
          sizes={sizes}
          priority={priority}
          fetchPriority={fetchPriority}
          style={posStyle}
          className={`${fitClass} ${
            posStyle ? "[object-position:var(--op-p)] md:[object-position:var(--op-d)]" : ""
          } ${imgClassName}`}
        />
      ) : (
        // Zástupná plocha: rola img + popis, aby čítačka vedela, že tu
        // fotka bude (a nie že chýba omylom).
        <div role="img" aria-label={alt} className="absolute inset-0">
          {labelPlacement !== "none" && (
            <span
              // text-fg/85 (nie text-muted): na tóne dlaždice mal štítok 2,68 : 1 (Lighthouse
              // color-contrast, 2026-12-09); cieľ ≥ 4,5 : 1 vo všetkých troch témach
              className={`absolute left-3 text-label text-fg/85 md:left-4 ${
                labelPlacement === "top" ? "top-3 md:top-4" : "bottom-3 md:bottom-4"
              }`}
            >
              [{soonLabel}]
            </span>
          )}
        </div>
      )}
      {/* [ukážka] — fotka je len dočasná ukážka na vývoj, nie Matejova práca */}
      {src && sampleLabel && (
        <span className="absolute top-3 left-3 z-[1] rounded-full bg-black/45 px-2.5 py-1 text-label text-on-photo backdrop-blur-md md:top-4 md:left-4">
          [{sampleLabel}]
        </span>
      )}
      {children}
    </figure>
  );
}
