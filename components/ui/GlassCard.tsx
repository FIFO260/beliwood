// ============================================================
// components/ui/GlassCard.tsx — sklenená karta s údajmi o diele
// ============================================================
// Karta z hero domovskej stránky, použitá aj na detaile diela:
// tmavé sklo (DESIGN.md „Dark Glass", čierna 30–45 % + rozmazanie),
// svetlý text (on-photo) — čitateľná na akejkoľvek fotke v oboch
// témach. Údaje v hranatých zátvorkách: [Drevo] Orech.
//
// Bez hookov → dá sa použiť v serverovom aj klientskom komponente.
// Ďalšie atribúty (napr. data-enter pre animáciu) sa odovzdajú
// priamo elementu <aside>.
// ============================================================

import Link from "next/link";
import Arrow from "@/components/ui/Arrow";

type Value = string | number | null;

export default function GlassCard({
  title,
  titleAs: TitleTag = "p",
  titleLang,
  rows,
  soonLabel,
  sampleLabel,
  link,
  label,
  className = "",
  beside = false,
  ...rest
}: {
  title: string;
  /** na detaile diela je názov hlavným nadpisom stránky (h1) */
  titleAs?: "p" | "h1";
  /** jazyk názvu, keď sa líši od jazyka stránky (preklad chýba → sk) */
  titleLang?: string;
  /** [popisok, hodnota]; hodnota null → [čoskoro] */
  rows: [string, Value][];
  soonLabel: string;
  /** štítok ukážkovej fotky (len vývoj) */
  sampleLabel?: string;
  link?: { href: string; label: string };
  /** aria-label karty (napr. „O diele") */
  label: string;
  className?: string;
  /** na počítači stojí VEDĽA fotky (na plochu stránky), nie na nej:
   *  bez skla, text v bežných farbách; na telefóne ostáva sklo na fotke */
  beside?: boolean;
} & Omit<React.HTMLAttributes<HTMLElement>, "title">) {
  return (
    <aside
      aria-label={label}
      className={`rounded-md border border-on-photo/15 bg-black/30 p-4 text-on-photo backdrop-blur-md md:p-5 ${
        beside ? "md:border-line md:bg-transparent md:text-fg md:backdrop-blur-none" : ""
      } ${className}`}
      {...rest}
    >
      <TitleTag lang={titleLang} className="flex items-baseline justify-between gap-3 text-body font-medium">
        {title}
        {/* ukážková fotka (len vývoj) — nikto si ju nesmie pomýliť s prácou */}
        {sampleLabel && <span className="text-label font-normal text-on-photo/70">[{sampleLabel}]</span>}
      </TitleTag>
      {rows.length > 0 && (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-label">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className={beside ? "text-on-photo/70 md:text-muted" : "text-on-photo/70"}>[{k}]</dt>
              <dd>{v ?? `[${soonLabel}]`}</dd>
            </div>
          ))}
        </dl>
      )}
      {link && (
        <Link
          href={link.href}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-on-photo/40 px-4 py-2 text-label transition-surface hover:bg-on-photo hover:text-black"
        >
          {link.label}
          <Arrow />
        </Link>
      )}
    </aside>
  );
}
