"use client";

// ============================================================
// components/admin/PhotoManager.tsx — fotky diela / materiálu
// ============================================================
// Filip 2026-12-02 (Matej pridáva VEĽA fotiek naraz z Android mobilu):
//
// NAHRÁVANIE
//  - jedno tlačidlo „Pridať fotky": výber viacerých fotiek z galérie
//    alebo fotoaparátu (<input type=file multiple accept=image/*>),
//  - každá fotka sa v prehliadači zmenší (a HEIC → JPEG,
//    lib/compressImage.ts) a nahrá SAMOSTATNE, najviac 3 naraz,
//  - každá má vlastný pruh priebehu; zlyhaná ukáže chybu a „Skúsiť
//    znova" a NEZASTAVÍ ostatné,
//  - limit 20 fotiek na dielo (zvyšok sa ani nezačne nahrávať),
//  - prvá nahraná fotka je hlavná, kým Matej nevyberie inú.
//
// PORADIE
//  - ťahanie za úchyt (⠿ ikonka): funguje prstom aj myšou (pointer
//    events — HTML „drag and drop" na dotykových displejoch nefunguje);
//    úchyt má touch-action: none, takže ťahanie nescrolluje stránku,
//  - šípky ↑ ↓ a „Nastaviť ako hlavnú" — pre čítačku obrazovky,
//    klávesnicu aj keď je ťahanie neohrabané.
// Poradie sa uloží hneď (PATCH), pri chybe sa vráti pôvodné.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import AdminThumb from "./AdminThumb";
import t from "@/dictionaries/admin.sk.json";
import { compressImage, uploadWithProgress } from "@/lib/compressImage";
import { Button, Notice, api } from "./ui";

export interface AdminPhoto {
  id: number;
  url: string;
  width: number;
  height: number;
  palette: string[];
}

type QueueItem = {
  key: string;
  file: File;
  name: string;
  status: "waiting" | "compressing" | "uploading" | "failed";
  progress: number;
  error?: string;
};

const CONCURRENCY = 3;

// Generické <P>: diela posielajú fotky aj s rámovaním (fáza 4b),
// materiály bez neho — komponent s nimi len narába ako s celkom.
export default function PhotoManager<P extends AdminPhoto>({
  photos,
  onChange,
  baseUrl,
  max = 20,
}: {
  photos: P[];
  onChange: (photos: P[]) => void;
  /** napr. /api/admin/works/12/photos */
  baseUrl: string;
  max?: number;
}) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // aktuálne fotky aj pre asynchrónne nahrávanie (bez starých hodnôt)
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // ── fronta nahrávania ─────────────────────────────────────
  // queueRef = vždy aktuálna fronta (aj vnútri bežiacich nahrávaní);
  // running = koľko fotiek sa práve spracúva (najviac CONCURRENCY).
  // Plánovač (pump) sa spúšťa len z udalostí: výber fotiek, „Skúsiť
  // znova" a dokončenie jednej fotky — nie z efektu.
  const queueRef = useRef<QueueItem[]>([]);
  const running = useRef(0);
  const setQ = useCallback((fn: (q: QueueItem[]) => QueueItem[]) => {
    queueRef.current = fn(queueRef.current);
    setQueue(queueRef.current);
  }, []);
  const update = useCallback(
    (key: string, patch: Partial<QueueItem>) => setQ((q) => q.map((it) => (it.key === key ? { ...it, ...patch } : it))),
    [setQ],
  );

  const runOne = useCallback(
    async (item: QueueItem) => {
      try {
        update(item.key, { status: "compressing", progress: 0, error: undefined });
        const small = await compressImage(item.file, 2400, 0.85);
        update(item.key, { status: "uploading" });
        const res = (await uploadWithProgress(baseUrl, small, (p) => update(item.key, { progress: p }), 90_000)) as unknown as {
          photo: P;
        };
        const next = [...photosRef.current, res.photo];
        photosRef.current = next;
        onChange(next);
        setQ((q) => q.filter((it) => it.key !== item.key));
      } catch (e) {
        update(item.key, { status: "failed", error: e instanceof Error ? e.message : t.common.error });
      }
    },
    [baseUrl, onChange, setQ, update],
  );

  // obyčajná funkcia (nie useCallback) — volá sama seba po dokončení
  function pump() {
    while (running.current < CONCURRENCY) {
      const next = queueRef.current.find((q) => q.status === "waiting");
      if (!next) break;
      running.current++;
      update(next.key, { status: "compressing" });
      void runOne(next).finally(() => {
        running.current--;
        pump();
      });
    }
  }

  const pick = (files: FileList | null) => {
    if (!files?.length) return;
    setMessage(null);
    setError(null);
    const room = max - photos.length - queue.length;
    if (room <= 0) return setError(t.photos.limit);
    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) setMessage(t.photos.limitSome.replace("{n}", String(room)));
    setQ((q) => [
      ...q,
      ...chosen.map((file, i) => ({
        key: `${Date.now()}-${i}-${file.name}`,
        file,
        name: file.name,
        status: "waiting" as const,
        progress: 0,
      })),
    ]);
    if (inputRef.current) inputRef.current.value = "";
    pump();
  };

  // ── poradie ───────────────────────────────────────────────
  const saveOrder = async (next: P[], before: P[]) => {
    onChange(next);
    const r = await api(baseUrl, { method: "PATCH", json: { order: next.map((p) => p.id) } });
    if (!r.ok) {
      onChange(before);
      setError(r.error ?? t.common.error);
    }
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    const [p] = next.splice(from, 1);
    next.splice(to, 0, p);
    void saveOrder(next, photos);
  };
  const remove = async (photo: P) => {
    if (!window.confirm(t.photos.deleteConfirm)) return;
    const before = photos;
    onChange(photos.filter((p) => p.id !== photo.id));
    const r = await api(`${baseUrl}/${photo.id}`, { method: "DELETE" });
    if (!r.ok) {
      onChange(before);
      setError(r.error ?? t.common.error);
    }
  };

  // ── ťahanie za úchyt (pointer events) ─────────────────────
  const gridRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const startDrag = (index: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ from: index, over: index });
  };
  const moveDrag = (e: React.PointerEvent) => {
    if (!drag || !gridRef.current) return;
    // položka pod prstom (úchyt má pointer capture → elementFromPoint)
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-index]");
    const over = el ? Number(el.dataset.index) : drag.over;
    if (over !== drag.over) setDrag({ ...drag, over });
  };
  const endDrag = () => {
    if (drag && drag.from !== drag.over) move(drag.from, drag.over);
    setDrag(null);
  };

  // náhľad poradia počas ťahania
  const shown = (() => {
    if (!drag || drag.from === drag.over) return photos;
    const next = [...photos];
    const [p] = next.splice(drag.from, 1);
    next.splice(drag.over, 0, p);
    return next;
  })();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => inputRef.current?.click()} disabled={photos.length + queue.length >= max}>
          {t.photos.add}
        </Button>
        <span className="text-ui-sm text-muted tabular-nums">
          {photos.length} / {max}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => pick(e.target.files)}
        />
      </div>
      <p className="mt-2 text-ui-sm text-muted">{t.photos.addHint}</p>

      <div className="mt-3 flex flex-col gap-2" aria-live="polite">
        {message && <Notice>{message}</Notice>}
        {error && <Notice kind="error">{error}</Notice>}
      </div>

      {/* fronta: každá fotka zvlášť, s priebehom a „Skúsiť znova" */}
      {queue.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {queue.map((q) => (
            <li key={q.key} className="rounded-md border border-line px-4 py-3">
              <div className="flex items-center justify-between gap-3 text-ui-sm">
                <span className="min-w-0 truncate">{q.name}</span>
                <span className={q.status === "failed" ? "text-accent-text" : "text-muted"}>
                  {q.status === "failed" ? t.photos.failed : q.status === "uploading" ? `${t.photos.uploading} ${q.progress} %` : t.photos[q.status]}
                </span>
              </div>
              {q.status !== "failed" ? (
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div
                    className="h-full origin-left bg-fg transition-transform duration-200"
                    style={{ transform: `scaleX(${q.status === "uploading" ? q.progress / 100 : q.status === "compressing" ? 0.05 : 0})` }}
                  />
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-ui-sm text-accent-text">{q.error}</span>
                  <Button className="min-h-9 px-4 text-ui-sm" onClick={() => {
                      update(q.key, { status: "waiting", progress: 0 });
                      pump();
                    }}>
                    {t.photos.retry}
                  </Button>
                  <Button className="min-h-9 px-4 text-ui-sm" onClick={() => setQ((all) => all.filter((x) => x.key !== q.key))}>
                    {t.photos.dismiss}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {photos.length === 0 && queue.length === 0 ? (
        <p className="mt-5 rounded-md border border-dashed border-line px-4 py-8 text-center text-ui-sm text-muted">{t.photos.empty}</p>
      ) : (
        <>
          {photos.length > 1 && <p className="mt-5 text-ui-sm text-muted">{t.photos.dragHint}</p>}
          <ul ref={gridRef} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => {
              const realIndex = photos.findIndex((x) => x.id === p.id);
              const dragging = drag && photos[drag.from]?.id === p.id;
              return (
                <li key={p.id} data-index={i} className={`rounded-md border bg-surface p-2 ${dragging ? "border-fg" : "border-line"}`}>
                  <div className="relative aspect-square overflow-hidden rounded-sm">
                    <AdminThumb size="large" src={p.url} sizes="(min-width: 1024px) 18vw, 45vw" className="object-cover" />
                    {i === 0 && (
                      <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2.5 py-1 text-ui-sm text-on-photo backdrop-blur-md">
                        {t.photos.cover}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    {/* úchyt na ťahanie */}
                    <button
                      type="button"
                      aria-label={t.photos.dragHint}
                      className="flex h-11 w-11 cursor-grab touch-none items-center justify-center rounded-full text-muted hover:text-fg active:cursor-grabbing"
                      onPointerDown={startDrag(realIndex)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={() => setDrag(null)}
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                        {[6, 12, 18].flatMap((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
                      </svg>
                    </button>
                    <IconBtn label={t.photos.up} disabled={realIndex === 0} onClick={() => move(realIndex, realIndex - 1)} d="M12 18V6M6.5 11.5 12 6l5.5 5.5" />
                    <IconBtn label={t.photos.down} disabled={realIndex === photos.length - 1} onClick={() => move(realIndex, realIndex + 1)} d="M12 6v12M6.5 12.5 12 18l5.5-5.5" />
                    <IconBtn label={t.photos.delete} onClick={() => remove(p)} d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" className="ml-auto" />
                  </div>
                  {realIndex > 0 && (
                    <button type="button" onClick={() => move(realIndex, 0)} className="mt-1 min-h-9 w-full rounded-full text-ui-sm text-muted hover:text-fg">
                      {t.photos.makeCover}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {/* krátky návod na fotenie priamo v admine (Filip 2026-12-06: odkaz na
          docs/foto-navod.md Matejovi nič nehovorí). <details> = rozbaľovanie
          funguje aj bez JavaScriptu a čítačka ho ohlási ako rozbaľovací. */}
      <details className="group mt-4 rounded-md border border-line">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-ui-sm text-fg [&::-webkit-details-marker]:hidden">
          {t.photos.guideTitle}
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
            ↓
          </span>
        </summary>
        <ul className="flex list-disc flex-col gap-1.5 px-4 pb-4 pl-8 text-ui-sm text-muted">
          {t.photos.guideItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function IconBtn({ label, d, onClick, disabled, className = "" }: { label: string; d: string; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-fg disabled:opacity-30 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}
