// ============================================================
// components/ui/Arrow.tsx — šípka kreslená ako SVG
// ============================================================
// PREČO nie znak „→" alebo „↓": znaky z písma majú v každom fonte
// inú hrúbku a polohu. Kreslená šípka má rovnakú 1,5 px linku ako
// vlasové čiary webu a dá sa otáčať (smer: right / down / up).
// Farba = currentColor (preberá farbu textu okolo).
// ============================================================

const ROTATE = { right: 0, down: 90, left: 180, up: -90 } as const;

export default function Arrow({
  dir = "right",
  className = "",
}: {
  dir?: keyof typeof ROTATE;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={`inline-block h-[0.85em] w-[0.85em] shrink-0 ${className}`}
      style={{ transform: `rotate(${ROTATE[dir]}deg)` }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    >
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  );
}
