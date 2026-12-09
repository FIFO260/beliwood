"use client";

// ============================================================
// components/admin/AdminThumb.tsx — miniatúra fotky v admine so značkou „súbor chýba"
// ============================================================
// Keď súbor fotky vráti 404 (zmazaný z úložiska, nepodarený upload),
// verejný web ukáže záložnú plochu, ale admin si to musí všimnúť, aby
// fotku nahral znova (Filip 2026-12-08). Miniatúra preto pri chybe
// načítania ukáže odznak:
//  - veľká miniatúra (správa fotiek): odznak s textom „súbor chýba",
//  - malá (zoznamy diel a materiálov): červený vykričník s popisom.
// Chyba sa zistí udalosťou `error` aj kontrolou po hydratácii (obrázok
// mohol zlyhať skôr, než React pripojil obsluhu).
// ============================================================

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import t from "@/dictionaries/admin.sk.json";

export default function AdminThumb({
  size = "small",
  ...props
}: Omit<ImageProps, "alt" | "onError" | "fill"> & { size?: "small" | "large" }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <>
      {!failed && <Image ref={ref} alt="" fill onError={() => setFailed(true)} {...props} />}
      {failed &&
        (size === "large" ? (
          <span
            role="img"
            aria-label={t.photos.missing}
            className="absolute inset-0 flex items-center justify-center bg-surface px-2 text-center text-ui-sm text-accent-text"
          >
            {t.photos.missing}
          </span>
        ) : (
          <span
            role="img"
            aria-label={t.photos.missing}
            title={t.photos.missing}
            className="absolute inset-0 flex items-center justify-center bg-surface text-ui-sm font-medium text-accent-text"
          >
            !
          </span>
        ))}
    </>
  );
}
