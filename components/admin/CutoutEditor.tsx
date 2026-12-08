"use client";

// ============================================================
// components/admin/CutoutEditor.tsx — výrez predmetu pre hero
// ============================================================
// Filip 2026-12-02 (Matej má Android): výrez z galérie mobilu je
// orezaný tesne okolo predmetu, takže nesedí na celú fotku. Preto:
//  1) Matej nahrá AKÉKOĽVEK priehľadné PNG (server overí priehľadnosť),
//  2) v náhľade (hlavná fotka + BELIWOOD + výrez) ho POTIAHNE na miesto
//     prstom alebo myšou a veľkosť zmení POSUVNÍKOM alebo DVOMA PRSTAMI
//     (pinch); „Pôvodná poloha" vráti začiatok,
//  3) uloží sa stred výrezu (x, y) a jeho šírka (scale) v PERCENTÁCH
//     FOTKY — preto sedí na každej veľkosti obrazovky (verejná stránka
//     prepočíta percentá podľa toho, ako je fotka v hero orezaná).
// Náhľad ukazuje celú fotku (bez orezania), aby poloha bola presná;
// BELIWOOD v náhľade je približný (v hero závisí od tvaru obrazovky).
// touch-action: none LEN na výreze — inde sa stránka scrolluje normálne.
//
// 2026-12-08: výrez patrí FOTKE, nie dielu. Každá fotka diela môže mať
// vlastný — hero ukáže v každej téme fotku zvolenú v admine → Domov
// (napr. Pôvodná = pero na lúke, Tmavá a Svetlá = pero na stole).
// Hore sa vyberie fotka (malé náhľady, ● = fotka už má výrez), pod tým
// je editor výrezu pre ňu. Výrez na ROVNAKOM PLÁTNE ako fotka (predmet
// vyrezaný priamo z nej) server umiestni rovno na 50 / 50 / 100 %.
// ============================================================

import { useRef, useState } from "react";
import t from "@/dictionaries/admin.sk.json";
import { uploadWithProgress } from "@/lib/compressImage";
import { Button, Notice, api } from "./ui";

export interface Cutout {
  url: string;
  x: number;
  y: number;
  scale: number;
}

/** Fotka diela, ku ktorej patrí výrez (z AdminWork.photos). */
export interface CutoutPhoto {
  id: number;
  url: string;
  width: number;
  height: number;
  cutout: Cutout | null;
}

/** Predvolená poloha orezaného predmetu (z galérie mobilu). */
const DEFAULT = { x: 50, y: 60, scale: 45 };
/** Výrez na rovnakom plátne ako fotka sedí presne takto. */
const SAME_CANVAS = { x: 50, y: 50, scale: 100 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Výber fotky + editor jej výrezu. Stav výrezu drží rodič (WorkEditor)
 * v `photos[].cutout`; po uložení dostane novú hodnotu cez onChange.
 */
export default function CutoutEditor({
  workId,
  photos,
  onChange,
}: {
  workId: number;
  photos: CutoutPhoto[];
  onChange: (photoId: number, c: Cutout | null) => void;
}) {
  // predvolene prvá fotka, ktorá už výrez má, inak hlavná fotka
  const [selectedId, setSelectedId] = useState<number | null>(
    () => photos.find((p) => p.cutout)?.id ?? photos[0]?.id ?? null,
  );
  const photo = photos.find((p) => p.id === selectedId) ?? photos[0] ?? null;
  if (!photo) return <Notice>{t.editor.cutoutNeedPhoto}</Notice>;
  return (
    <div>
      {photos.length > 1 && (
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t.editor.cutoutPickPhoto}>
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === photo.id}
              onClick={() => setSelectedId(p.id)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 ${
                p.id === photo.id ? "border-fg" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- malý náhľad v admine */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              {/* bodka = fotka už má výrez */}
              {p.cutout && <span aria-hidden className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full border border-black/40 bg-accent-text" />}
              <span className="sr-only">
                {t.framing.photoN.replace("{n}", String(i + 1))}
                {p.cutout ? ` (${t.editor.cutoutHas})` : ""}
              </span>
            </button>
          ))}
        </div>
      )}
      {/* key = id fotky → pri prepnutí fotky sa editor založí nanovo
          (vlastný stav polohy, ťahania a chýb) */}
      <PhotoCutoutEditor
        key={photo.id}
        workId={workId}
        photo={photo}
        onChange={(c) => onChange(photo.id, c)}
      />
    </div>
  );
}

function PhotoCutoutEditor({
  workId,
  photo,
  onChange,
}: {
  workId: number;
  photo: CutoutPhoto;
  onChange: (c: Cutout | null) => void;
}) {
  const cover = photo;
  const cutout = photo.cutout;
  const base = `/api/admin/works/${workId}/photos/${photo.id}/cutout`;
  // pomer strán výrezu (zistí sa po načítaní obrázka) → „Pôvodná poloha"
  // vráti 50/50/100 pri výreze na rovnakom plátne, inak DEFAULT
  const [cutAspect, setCutAspect] = useState<number | null>(null);
  const resetPos =
    cutAspect !== null && Math.abs(cutAspect - photo.width / photo.height) < 0.01 ? SAME_CANVAS : DEFAULT;
  const [pos, setPos] = useState(cutout ? { x: cutout.x, y: cutout.y, scale: cutout.scale } : DEFAULT);
  // keď príde nový výrez zvonka (nahratie), prevezmi jeho polohu
  const [lastUrl, setLastUrl] = useState(cutout?.url ?? null);
  if ((cutout?.url ?? null) !== lastUrl) {
    setLastUrl(cutout?.url ?? null);
    setPos(cutout ? { x: cutout.x, y: cutout.y, scale: cutout.scale } : DEFAULT);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ x: number; y: number; px: number; py: number; scale: number; dist: number } | null>(null);

  const dirty = !!cutout && (pos.x !== cutout.x || pos.y !== cutout.y || pos.scale !== cutout.scale);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const res = (await uploadWithProgress(base, file, () => {}, 90_000)) as unknown as { cutout: Cutout };
      onChange(res.cutout);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async (next: { x: number; y: number; scale: number } | null) => {
    setBusy(true);
    setError(null);
    const r = await api<{ cutout: Cutout | null }>(base, { method: "PATCH", json: { cutout: next } });
    setBusy(false);
    if (!r.ok) return setError(r.error ?? t.common.error);
    onChange(r.data?.cutout ?? null);
    setSaved(true);
  };

  // ── ťahanie a pinch ───────────────────────────────────────
  const rect = () => boxRef.current!.getBoundingClientRect();
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const dist = pts.length === 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    start.current = { x: pos.x, y: pos.y, px: e.clientX, py: e.clientY, scale: pos.scale, dist };
    setSaved(false);
  };
  const moveP = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const r = rect();
    if (pts.length >= 2 && start.current.dist > 0) {
      // dva prsty → veľkosť podľa vzdialenosti prstov
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      setPos((p) => ({ ...p, scale: clamp(Math.round(start.current!.scale * (d / start.current!.dist)), 5, 150) }));
    } else {
      const dx = ((e.clientX - start.current.px) / r.width) * 100;
      const dy = ((e.clientY - start.current.py) / r.height) * 100;
      setPos((p) => ({ ...p, x: clamp(start.current!.x + dx, -20, 120), y: clamp(start.current!.y + dy, -20, 120) }));
    }
  };
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    // po zdvihnutí jedného z dvoch prstov pokračuj ťahaním od aktuálnej polohy
    const rest = [...pointers.current.values()][0];
    start.current = rest ? { x: pos.x, y: pos.y, px: rest.x, py: rest.y, scale: pos.scale, dist: 0 } : null;
  };

  return (
    <div>
      <p className="text-ui-sm text-muted">{t.editor.cutoutHint}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant={cutout ? "secondary" : "primary"} disabled={busy} onClick={() => fileRef.current?.click()}>
          {cutout ? t.editor.cutoutReplace : t.editor.cutoutUpload}
        </Button>
        {cutout && (
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`${t.editor.cutoutRemove}?`)) void save(null);
            }}
          >
            {t.editor.cutoutRemove}
          </Button>
        )}
        <input ref={fileRef} type="file" accept="image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      {error && (
        <div className="mt-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}

      {cutout && (
        <>
          <p className="mt-5 text-ui-sm text-muted">{t.editor.cutoutDrag}</p>
          {/* náhľad: celá fotka v pomere strán; [container-type] → BELIWOOD v cqw */}
          <div
            ref={boxRef}
            className="relative mt-3 w-full overflow-hidden rounded-lg bg-surface select-none [container-type:inline-size]"
            style={{ aspectRatio: `${cover.width} / ${cover.height}` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- presný náhľad bez optimalizácie */}
            <img src={cover.url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
            <div aria-hidden className="absolute inset-0 bg-black/30" />
            <p aria-hidden className="pointer-events-none absolute inset-x-0 top-[18%] text-center leading-[0.8] font-medium tracking-[-0.05em] text-on-photo" style={{ fontSize: "19cqw" }}>
              BELIWOOD
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- výrez s priehľadnosťou, presná poloha */}
            <img
              src={cutout.url}
              alt=""
              draggable={false}
              onLoad={(e) => setCutAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
              onPointerDown={down}
              onPointerMove={moveP}
              onPointerUp={up}
              onPointerCancel={up}
              className="absolute max-w-none cursor-grab touch-none brightness-[0.7] active:cursor-grabbing"
              style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${pos.scale}%`, transform: "translate(-50%, -50%)" }}
            />
          </div>

          <label className="mt-4 block text-ui-sm text-muted">
            {t.editor.cutoutSize}: <span className="text-fg tabular-nums">{pos.scale} %</span>
            <input
              type="range"
              min={5}
              max={150}
              step={1}
              value={pos.scale}
              onChange={(e) => {
                setSaved(false);
                setPos((p) => ({ ...p, scale: Number(e.target.value) }));
              }}
              className="mt-2 block h-11 w-full accent-[var(--accent-text)]"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={busy || !dirty} onClick={() => save({ x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10, scale: pos.scale })}>
              {t.editor.cutoutSave}
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                setSaved(false);
                setPos(resetPos);
              }}
            >
              {t.editor.cutoutReset}
            </Button>
            {saved && !dirty && (
              <span role="status" className="text-ui-sm text-muted">
                {t.common.saved}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
