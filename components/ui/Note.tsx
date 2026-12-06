// ============================================================
// components/ui/Note.tsx — pokojná poznámka namiesto obsahu
// ============================================================
// Keď nie je čo ukázať (prázdna kategória, žiadne diela) alebo sa
// databáza nedala načítať (SPEC §9), stránka ukáže jednu tichú vetu
// v hranatých zátvorkách — žiadny červený rámik ani „Error".
// role="status": čítačka obrazovky ju oznámi, ale nevyruší.
// ============================================================

export default function Note({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="max-w-[46ch] text-lead text-muted">
      [{children}]
    </p>
  );
}
