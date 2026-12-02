"use client";

// ============================================================
// components/admin/PhotoFramingEditor.tsx — ako sa fotka ukáže (fáza 4b)
// ============================================================
// Filip 2026-12-02: perá sú vysoké a tenké a v pevných rámoch sa
// orezávali. Tu Matej (hlavne na Android mobile) pre KAŽDÚ fotku:
//  1) vyberie režim: Auto (predvolené, netreba nič robiť) / Výrez /
//     Celá fotka,
//  2) ťukne na OHNISKO — bod, ktorý má zostať vo výreze,
//  3) hneď vidí NÁHĽAD všetkých miest na webe (hero, Vybrané práce,
//     časová os, karta, detail, galéria) na telefóne aj počítači.
//
// JEDEN VÝPOČET: náhľad kreslí ten istý komponent Photo a tá istá
// funkcia z lib/photoFrame.ts ako verejný web → čo je tu, to je tam.
// Pozadie pod „celou fotkou" je pre celý web jedno (rozmazaná kópia,
// FRAME_BACKGROUND), preto ho tu nevyberá.
//
// UKLADANIE: hneď (ako tón) — režim po ťuknutí, ohnisko po pustení
// prsta / klávesy. Medzitým sa náhľad mení živo z lokálneho stavu.
// ============================================================

import { useRef, useState } from "react";
import t from "@/dictionaries/admin.sk.json";
import Photo from "@/components/ui/Photo";
import { PLACES, frameRatios, resolveFrame, type PlaceId } from "@/lib/photoFrame";
import type { AdminWork } from "@/lib/admin/repo";
import { Notice, api } from "./ui";

type WorkPhoto = AdminWork["photos"][number];
type Fit = "auto" | "cover" | "contain";
type Device = "phone" | "desktop";

/** Miesta hlavnej fotky (v poradí ako na webe); ostatné fotky len galéria. */
const COVER_PLACES: PlaceId[] = ["hero", "selected", "timeline", "card", "detail"];
const OTHER_PLACES: PlaceId[] = ["gallery"];

// Šírka náhľadu v px — telefón užší, aby sa vošli dva vedľa seba
const CELL_W: Record<Device, string> = { phone: "w-[9.5rem]", desktop: "w-[15rem]" };

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export default function PhotoFramingEditor({
  workId,
  photos,
  tone,
  onChange,
}: {
  workId: number;
  photos: WorkPhoto[];
  tone: string | null;
  onChange: (photo: WorkPhoto) => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(photos[0]?.id ?? null);
  const [device, setDevice] = useState<Device>("phone");
  // rozpracované ohnisko počas ťahania (pred uložením); null = berie sa z fotky
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const index = Math.max(0, photos.findIndex((p) => p.id === selectedId));
  const photo = photos[index];
  if (!photo) return null;

  const isCover = index === 0;
  const fit: Fit = photo.fit ?? "auto";
  const focal = draft ?? { x: photo.focalX, y: photo.focalY };
  // rámovanie pre náhľad = uložená fotka + rozpracované ohnisko
  const frame = { ...photo, focalX: focal.x, focalY: focal.y };

  /** Uloží režim + ohnisko (vždy celý stav — server to vyžaduje). */
  const save = async (next: { fit: Fit; x: number; y: number }) => {
    setStatus(null);
    const r = await api<{ photo: WorkPhoto }>(`/api/admin/works/${workId}/photos/${photo.id}`, {
      method: "PATCH",
      json: { fit: next.fit, focalX: next.x, focalY: next.y },
    });
    if (!r.ok || !r.data) {
      setStatus({ kind: "error", text: r.error ?? t.common.error });
      setDraft(null);
      return;
    }
    onChange(r.data.photo);
    setDraft(null);
    setStatus({ kind: "info", text: t.framing.saved });
  };

  /** Poloha prsta/myši → ohnisko v % zobrazenej fotky. */
  const pointToFocal = (e: React.PointerEvent) => {
    const box = pickerRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = clamp(((e.clientX - box.left) / box.width) * 100);
    const y = clamp(((e.clientY - box.top) / box.height) * 100);
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    // zachytenie ukazovateľa: ťahanie pokračuje, aj keď prst vyjde z fotky
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointToFocal(e);
    if (p) setDraft(p);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const p = pointToFocal(e);
    if (p) setDraft(p);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    dragging.current = false;
    const p = pointToFocal(e) ?? draft;
    if (p) void save({ fit, ...p });
  };

  // klávesnica: šípky posúvajú ohnisko po 2 %, uloží sa po pustení klávesu
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!step) return;
    e.preventDefault();
    setDraft({ x: clamp(focal.x + step[0]), y: clamp(focal.y + step[1]) });
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (draft && e.key.startsWith("Arrow")) void save({ fit, ...draft });
  };

  const places = isCover ? COVER_PLACES : OTHER_PLACES;
  const fits: [Fit, string][] = [
    ["auto", t.framing.fitAuto],
    ["cover", t.framing.fitCover],
    ["contain", t.framing.fitContain],
  ];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ui-sm text-muted">{t.framing.hint}</p>

      {/* výber fotky: malé náhľady v rade (vodorovne posuvné na mobile) */}
      {photos.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t.framing.title}>
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === photo.id}
              onClick={() => {
                setSelectedId(p.id);
                setDraft(null);
                setStatus(null);
              }}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 ${
                p.id === photo.id ? "border-fg" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- malý náhľad v admine */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <span className="sr-only">
                {t.framing.photoN.replace("{n}", String(i + 1))}
                {i === 0 ? ` (${t.framing.cover})` : ""}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* režim */}
      <div>
        <p className="mb-2 text-ui-sm font-medium">{t.framing.fitLabel}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.framing.fitLabel}>
          {fits.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={fit === value}
              onClick={() => fit !== value && void save({ fit: value, ...focal })}
              className={`min-h-11 rounded-full border px-5 text-ui transition-surface ${
                fit === value ? "border-fg bg-fg text-canvas" : "border-line text-fg hover:border-fg"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-ui-sm text-muted">{t.framing.fitHint}</p>
      </div>

      {/* ohnisko: celá fotka, ťuknutie/ťahanie posúva bod */}
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <p className="text-ui-sm font-medium" id="focal-label">
            {t.framing.focal}
          </p>
          <button
            type="button"
            onClick={() => void save({ fit, x: 50, y: 50 })}
            disabled={focal.x === 50 && focal.y === 50}
            className="min-h-11 text-ui-sm text-muted underline-offset-4 hover:text-fg hover:underline disabled:opacity-40"
          >
            {t.framing.focalReset}
          </button>
        </div>
        <div
          ref={pickerRef}
          tabIndex={0}
          role="group"
          aria-labelledby="focal-label"
          aria-describedby="focal-hint focal-value"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragging.current = false;
            setDraft(null);
          }}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          // touch-none: prst ťahá ohnisko, nie stránku
          className="relative mx-auto w-fit max-w-full cursor-crosshair touch-none overflow-hidden rounded-md outline-offset-4 select-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- presné súradnice na celej fotke */}
          <img
            src={photo.url}
            alt=""
            draggable={false}
            className="block max-h-[55svh] w-auto max-w-full"
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
          />
          {/* značka ohniska: svetlý krúžok v tmavom krúžku → viditeľný na svetlej
              aj tmavej fotke (bez tieňa — DESIGN.md: No Shadow Rule) */}
          <span
            aria-hidden
            className="pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/50 p-px"
            style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
          >
            <span className="block h-full w-full rounded-full border-2 border-on-photo" />
          </span>
        </div>
        <p id="focal-hint" className="mt-2 text-ui-sm text-muted">
          {t.framing.focalHint}
        </p>
        <p id="focal-value" className="sr-only">
          {t.framing.focalValue.replace("{x}", String(Math.round(focal.x))).replace("{y}", String(Math.round(focal.y)))}
        </p>
      </div>

      {status && <Notice kind={status.kind}>{status.text}</Notice>}

      {/* náhľad všetkých miest, telefón / počítač */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-ui-sm font-medium">{t.framing.preview}</p>
          <div className="flex gap-2" role="group" aria-label={t.framing.preview}>
            {(["phone", "desktop"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={`min-h-11 rounded-full border px-4 text-ui-sm transition-surface ${
                  device === d ? "border-fg bg-fg text-canvas" : "border-line text-fg hover:border-fg"
                }`}
              >
                {d === "phone" ? t.framing.phone : t.framing.desktop}
              </button>
            ))}
          </div>
        </div>
        <ul className="flex flex-wrap items-start gap-4">
          {places.map((place) => {
            const ratio = frameRatios(frame, place)[device];
            const mode = resolveFrame(frame, place, ratio).mode;
            return (
              <li key={place} className={CELL_W[device]}>
                <Photo
                  src={photo.url}
                  alt=""
                  soonLabel=""
                  labelPlacement="none"
                  sizes="240px"
                  place={place}
                  frame={frame}
                  force={device}
                  tone={tone}
                  aspect={`${ratio}`}
                />
                <p className="mt-1.5 text-ui-sm">
                  {PLACES[place].label}{" "}
                  <span className="text-muted">· {mode === "contain" ? t.framing.whole : t.framing.crop}</span>
                </p>
              </li>
            );
          })}
        </ul>
        {photos.length > 1 && <p className="mt-3 text-ui-sm text-muted">{t.framing.coverOnly}</p>}
      </div>
    </div>
  );
}
