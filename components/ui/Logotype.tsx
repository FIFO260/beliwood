// ============================================================
// components/ui/Logotype.tsx — logotyp „BeliWood" v riadku (hlavička)
// ============================================================
// Filip 2026-12-07: namiesto textovej pilulky „BELIWOOD". Tvary písmen
// sú z pôvodného logotypu (public/logo.svg), farby z novej palety;
// dáta generuje scripts/brand-logo.ts (logotype.generated.ts).
//  - „Beli" = currentColor → sleduje farbu navigácie: nad fotkou hero
//    krémová (--on-photo) v oboch témach, inak farba textu témy
//    (krém v tmavej, atrament v svetlej),
//  - „Wood" = tehlová značky #A55F2D (rovnaká v oboch témach).
// Inline SVG (nie <img>): žiadna ďalšia požiadavka a farba ide z CSS.
// Ozdoba — názov nesie odkaz okolo (aria-label), preto aria-hidden.
// ============================================================

import { LOGOTYPE_BELI, LOGOTYPE_VIEWBOX, LOGOTYPE_WOOD } from "./logotype.generated";

const BRICK = "#A55F2D";

export default function Logotype({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={LOGOTYPE_VIEWBOX} className={className} aria-hidden focusable="false">
      <g fill="currentColor">
        {LOGOTYPE_BELI.map((s, i) => (
          <g key={i} transform={s.transform}>
            <path d={s.d} />
          </g>
        ))}
      </g>
      <g fill={BRICK}>
        {LOGOTYPE_WOOD.map((s, i) => (
          <g key={i} transform={s.transform}>
            <path d={s.d} />
          </g>
        ))}
      </g>
    </svg>
  );
}
