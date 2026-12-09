"use client";

// ============================================================
// components/ui/PhotoImage.tsx — <Image> so záložným zobrazením (404)
// ============================================================
// PREČO samostatný klientsky komponent: Photo je serverový komponent,
// takže nevie reagovať na chybu načítania. Keď súbor fotky chýba
// (404, zmazaný z úložiska), prehliadač by nechal prázdnu sivú plochu
// (tón diela) a ikonu rozbitého obrázka.
//
// Pri chybe sa obrázok nahradí:
//  1. rozmazanou kópiou fotky (~32 px, `blur`), ak je uložená, inak
//  2. samotnou plochou v tóne diela (tú kreslí Photo pod obrázkom).
// ŽIADNY štítok [čoskoro] (Filip 2026-12-08): chýbajúca fotka nie je
// „čoskoro", také označenie by návštevníka zavádzalo. Čítačka obrazovky
// dostane len alt text (role="img").
//
// Chyba sa zistí dvoma spôsobmi: udalosťou `error` a kontrolou po
// hydratácii (obrázok z HTML mohol zlyhať ešte pred tým, než React
// pripojil obsluhu udalosti — vtedy by sa `error` nikdy nezavolal).
// ============================================================

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

export default function PhotoImage({
  blur,
  alt,
  ...props
}: Omit<ImageProps, "onError"> & { blur?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    // hotové načítanie bez rozmerov = zlyhalo ešte pred hydratáciou
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div role="img" aria-label={alt} className="absolute inset-0" data-photo-missing>
        {blur && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={blur} alt="" aria-hidden className="h-full w-full object-cover" />
        )}
      </div>
    );
  }
  return <Image ref={ref} alt={alt} onError={() => setFailed(true)} {...props} />;
}
