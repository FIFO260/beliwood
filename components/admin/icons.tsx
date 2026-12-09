// ============================================================
// components/admin/icons.tsx — ikony adminu (kreslené SVG)
// ============================================================
// Jedna sada, rovnaká hrúbka čiary (1,5 px) ako šípky na webe
// (components/ui/Arrow). Žiadne emoji ani znaky ako ikony (craft floor).
// Farba = currentColor. aria-hidden — význam nesie text vedľa ikony.
// ============================================================

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-6 w-6 shrink-0",
};

/** Diela — fotka s rámom */
export const IconWorks = () => (
  <svg {...base}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="m3.5 16 4.5-4.5 4 4 3-3 5.5 5.5" />
    <circle cx="15.5" cy="9" r="1.5" />
  </svg>
);
/** Materiály — letokruhy */
export const IconMaterials = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="5.5" />
    <circle cx="12" cy="12" r="2.5" />
  </svg>
);
/** Domov — dom */
export const IconHome = () => (
  <svg {...base}>
    <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19z" />
    <path d="M9.5 20.5v-6h5v6" />
  </svg>
);
/** Účet — osoba */
export const IconAccount = () => (
  <svg {...base}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
  </svg>
);

/** Štatistiky — stĺpcový graf */
export const IconStats = () => (
  <svg {...base}>
    <path d="M4 20h16" />
    <rect x="5.5" y="12" width="3" height="8" rx="0.5" />
    <rect x="10.5" y="6" width="3" height="14" rx="0.5" />
    <rect x="15.5" y="9" width="3" height="11" rx="0.5" />
  </svg>
);
