"use client";

// ============================================================
// components/admin/HomeSettings.tsx — obsah domovskej stránky
// ============================================================
// Filip 2026-12-02: dielo v hero, „Vybrané práce" (najviac 5, v
// poradí), úvodný odsek, texty „O mne" a portrét. Ponúkajú sa len
// zverejnené diela. Prázdne polia = web použije zálohu (slovník,
// najnovšie diela). Portrét sa ukáže LEN po potvrdení súhlasu
// (lib/author.ts) — tu sa dá nahrať vopred.
// Ukladá sa všetko naraz tlačidlom Uložiť (server celý objekt overí).
//
// 2026-12-08: FOTKA V HERO PODĽA TÉMY (Pôvodná / Tmavá / Svetlá). Pre
// každú tému sa dá zvoliť ľubovoľná fotka zverejneného diela (s jej
// výrezom z editora diela) alebo „Predvolené" = hlavná fotka diela
// vybraného vyššie. Karta v hero ukáže dielo, ku ktorému fotka patrí.
// ============================================================

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import type { HeroPhotos, HomeContent, I18nText } from "@/lib/db/schema";
import { uploadWithProgress, compressImage } from "@/lib/compressImage";
import I18nField from "./I18nField";
import { Button, Notice, api, inputClass } from "./ui";
import StickyBar from "./StickyBar";

export interface PickWork {
  id: number;
  name: string;
  cover: string | null;
  /** všetky fotky diela v poradí (prvá = hlavná) */
  photos: { id: number; url: string; hasCutout: boolean }[];
}

const THEME_KEYS: (keyof HeroPhotos)[] = ["original", "dark", "light"];

/**
 * Výber fotky pre hero jednej témy: „Predvolené" + náhľady fotiek
 * zoskupené podľa diela. Tlačidlá s aria-pressed (vybraná je jedna).
 */
function HeroPhotoPicker({
  label,
  value,
  works,
  onChange,
}: {
  label: string;
  value: number | null;
  works: PickWork[];
  onChange: (id: number | null) => void;
}) {
  const thumb = "relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2";
  return (
    <fieldset className="mt-6">
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={`${thumb} flex items-center justify-center bg-surface px-1 text-center text-ui-sm leading-tight ${
            value === null ? "border-fg" : "border-transparent"
          }`}
        >
          {t.home.heroPhotoDefault}
        </button>
        {works
          .filter((w) => w.photos.length)
          .map((w) => (
            <div key={w.id} className="min-w-0">
              <p className="mb-1 max-w-[14rem] truncate text-ui-sm text-muted">{w.name}</p>
              <div className="flex gap-2">
                {w.photos.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={value === p.id}
                    onClick={() => onChange(p.id)}
                    className={`${thumb} ${value === p.id ? "border-fg" : "border-transparent"}`}
                  >
                    <Image src={p.url} alt="" fill sizes="64px" className="object-cover" />
                    {/* bodka = fotka má výrez (efekt hĺbky v hero) */}
                    {p.hasCutout && <span aria-hidden className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full border border-black/40 bg-accent-text" />}
                    <span className="sr-only">
                      {w.name}, {t.framing.photoN.replace("{n}", String(i + 1))}
                      {p.hasCutout ? ` (${t.editor.cutoutHas})` : ""}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
      </div>
    </fieldset>
  );
}

export default function HomeSettings({ initial, works }: { initial: HomeContent; works: PickWork[] }) {
  const router = useRouter();
  const [c, setC] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const dirty = useMemo(() => JSON.stringify(c) !== JSON.stringify(saved), [c, saved]);
  const byId = useMemo(() => new Map(works.map((w) => [w.id, w])), [works]);

  const save = async () => {
    setBusy(true);
    setStatus(null);
    const r = await api<{ content: HomeContent }>("/api/admin/settings", { method: "PUT", json: c });
    setBusy(false);
    if (!r.ok || !r.data) return setStatus({ kind: "error", text: r.error ?? t.common.error });
    setC(r.data.content);
    setSaved(r.data.content);
    setStatus({ kind: "info", text: t.home.saved });
    router.refresh();
  };

  const moveSel = (i: number, d: -1 | 1) => {
    const next = [...c.selectedWorkIds];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setC({ ...c, selectedWorkIds: next });
  };

  const uploadPortrait = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setStatus(null);
    try {
      const small = await compressImage(file, 2400, 0.85);
      const res = (await uploadWithProgress("/api/admin/settings/portrait", small, () => {}, 90_000)) as unknown as { url: string };
      setC((x) => ({ ...x, portraitUrl: res.url }));
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof Error ? e.message : t.common.error });
    } finally {
      setBusy(false);
    }
  };

  const available = works.filter((w) => !c.selectedWorkIds.includes(w.id));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-ui-lg font-medium">{t.home.title}</h1>
      <p className="mt-1 text-ui-sm text-muted">{t.home.onlyPublished}</p>

      <section className="mt-8">
        <label className="block">
          <span className="mb-2 block font-medium">{t.home.hero}</span>
          <select
            value={c.heroWorkId ?? ""}
            onChange={(e) => setC({ ...c, heroWorkId: e.target.value ? Number(e.target.value) : null })}
            className={`${inputClass} appearance-none`}
          >
            <option value="">{t.home.heroAuto}</option>
            {works.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-ui-sm text-muted">{t.home.heroHint}</p>

        {/* fotka v hero pre každú tému webu */}
        <h2 className="mt-8 font-medium">{t.home.heroPhotos}</h2>
        <p className="mt-1 text-ui-sm text-muted">{t.home.heroPhotosHint}</p>
        {THEME_KEYS.map((k) => (
          <HeroPhotoPicker
            key={k}
            label={t.home.heroTheme[k]}
            value={c.heroPhotos[k]}
            works={works}
            onChange={(id) => setC({ ...c, heroPhotos: { ...c.heroPhotos, [k]: id } })}
          />
        ))}
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="mb-4 font-medium">{t.home.selected}</h2>
        {c.selectedWorkIds.length === 0 ? (
          <p className="text-ui-sm text-muted">{t.home.selectedEmpty}</p>
        ) : (
          <ol className="divide-y divide-line border-y border-line">
            {c.selectedWorkIds.map((id, i) => {
              const w = byId.get(id);
              return (
                <li key={id} className="flex min-h-16 items-center gap-3 py-2">
                  <span className="w-6 text-ui-sm text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-sm bg-surface">
                    {w?.cover && <Image src={w.cover} alt="" fill sizes="44px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{w?.name ?? `#${id}`}</span>
                  <Button className="min-h-11 w-11 px-0" aria-label={t.photos.up} disabled={i === 0} onClick={() => moveSel(i, -1)}>
                    ↑
                  </Button>
                  <Button className="min-h-11 w-11 px-0" aria-label={t.photos.down} disabled={i === c.selectedWorkIds.length - 1} onClick={() => moveSel(i, 1)}>
                    ↓
                  </Button>
                  <Button
                    className="min-h-11 px-4"
                    onClick={() => setC({ ...c, selectedWorkIds: c.selectedWorkIds.filter((x) => x !== id) })}
                  >
                    {t.common.remove}
                  </Button>
                </li>
              );
            })}
          </ol>
        )}
        {c.selectedWorkIds.length < 5 ? (
          <select
            value=""
            onChange={(e) => e.target.value && setC({ ...c, selectedWorkIds: [...c.selectedWorkIds, Number(e.target.value)] })}
            className={`${inputClass} mt-4 appearance-none`}
            aria-label={t.home.selectedAdd}
          >
            <option value="">{t.home.selectedAdd}</option>
            {available.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="mt-3 text-ui-sm text-muted">{t.home.selectedFull}</p>
        )}
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <I18nField label={t.home.intro} value={c.intro} onChange={(v: I18nText | null) => setC({ ...c, intro: v })} maxLength={600} multiline />
        <p className="mt-2 text-ui-sm text-muted">{t.home.introHint}</p>
      </section>

      <section className="mt-10 flex flex-col gap-6 border-t border-line pt-8">
        <h2 className="font-medium">{t.home.about}</h2>
        <I18nField label={t.home.p1} value={c.about.p1} onChange={(v) => setC({ ...c, about: { ...c.about, p1: v } })} maxLength={1500} multiline />
        <I18nField label={t.home.p2} value={c.about.p2} onChange={(v) => setC({ ...c, about: { ...c.about, p2: v } })} maxLength={1500} multiline />
      </section>

      <section className="mt-10 border-t border-line pt-8 pb-6">
        <h2 className="mb-2 font-medium">{t.home.portrait}</h2>
        <Notice>{t.home.portraitConsent}</Notice>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {c.portraitUrl && (
            <span className="relative h-28 w-24 overflow-hidden rounded-sm bg-surface">
              <Image src={c.portraitUrl} alt="" fill sizes="96px" className="object-cover" />
            </span>
          )}
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line px-5 font-medium transition-surface hover:border-fg">
            {t.home.portraitUpload}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadPortrait(e.target.files?.[0])} />
          </label>
          {c.portraitUrl && (
            <Button variant="danger" onClick={() => setC({ ...c, portraitUrl: null })}>
              {t.home.portraitRemove}
            </Button>
          )}
        </div>
      </section>

      <StickyBar>
        <div aria-live="polite" className="mb-2 empty:hidden">
          {status && <Notice kind={status.kind}>{status.text}</Notice>}
        </div>
        <Button variant="primary" disabled={busy || !dirty} onClick={save}>
          {busy ? t.common.saving : t.common.save}
        </Button>
      </StickyBar>
    </div>
  );
}
