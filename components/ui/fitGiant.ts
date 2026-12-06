// ============================================================
// components/ui/fitGiant.ts — obrí text, ktorý nikdy nepretečie
// ============================================================
// Obrie písmo (text-giant) má na úzkom displeji ~72 px. Dlhé slovo
// („Datenschutzerklärung", „Drevené") by sa nevošlo: pretieklo by cez
// okraj, alebo by ho prehliadač rozdelil spojovníkom („Dreve-né").
// Preto veľkosť zhora obmedzíme tak, aby sa NAJDLHŠIE slovo vošlo
// do šírky okna: (šírka − okraje) / (počet písmen × 0,6 em).
// 0,6 em ≈ priemerná šírka písmena Uncut Sans s malou rezervou.
// Výsledok je CSS hodnota pre style={{ fontSize }}.
// ============================================================

export function fitGiant(text: string): string {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => Array.from(w).length));
  return `min(var(--text-giant), calc((100vw - 2 * var(--gutter)) / ${(longest * 0.6).toFixed(2)}))`;
}
