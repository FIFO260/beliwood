"use client";

// ============================================================
// components/admin/WorkEditor.tsx — úprava jedného diela
// ============================================================
// Poradie na obrazovke (Filip 2026-12-02, „najprv fotky"):
//   1) Fotky — nahrávanie, poradie, hlavná fotka (ukladá sa HNEĎ),
//   1b) Ako sa fotka ukáže — režim, ohnisko, náhľad (fáza 4b, HNEĎ),
//   2) Údaje — názov a popis (SK + voliteľné jazyky), skupina, drevo,
//      materiál, rok, rozmery (ukladá sa tlačidlom Uložiť),
//   3) Tón — farby z hlavnej fotky (ukladá sa hneď po ťuknutí),
//   4) Výrez pre hlavnú stránku (vlastné ukladanie polohy),
//   5) Stav — Zverejniť / Skryť / Archivovať / Zmazať natrvalo.
// Spodná lišta s „Uložiť" ostáva na obrazovke (na mobile nad
// navigáciou). Pri neuložených zmenách varuje pred odchodom.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import type { AdminWork } from "@/lib/admin/repo";
import type { I18nText } from "@/lib/db/schema";
import PhotoManager from "./PhotoManager";
import PhotoFramingEditor from "./PhotoFramingEditor";
import CutoutEditor from "./CutoutEditor";
import I18nField from "./I18nField";
import { Button, Field, Notice, api, inputClass } from "./ui";
import StickyBar from "./StickyBar";

type Fields = {
  name: I18nText | null;
  description: I18nText | null;
  group: AdminWork["group"];
  wood: string | null;
  materialNote: string;
  year: string;
  dimensions: string;
};

const fieldsOf = (w: AdminWork): Fields => ({
  name: w.name,
  description: w.description,
  group: w.group,
  wood: w.wood,
  materialNote: w.materialNote ?? "",
  year: w.year ? String(w.year) : "",
  dimensions: w.dimensions ?? "",
});

const GROUP_KEYS = ["nabytok", "doplnky", "objekty", "material"] as const;

export default function WorkEditor({ initial, materials }: { initial: AdminWork; materials: { key: string; name: string }[] }) {
  const router = useRouter();
  const [work, setWork] = useState(initial);
  const [fields, setFields] = useState<Fields>(() => fieldsOf(initial));
  const [saved, setSaved] = useState<Fields>(() => fieldsOf(initial));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  // tlačidlo „Pokračovať na názov ↓" (len telefón, po prvej fotke)
  const [nameHint, setNameHint] = useState(false);

  const dirty = useMemo(() => JSON.stringify(fields) !== JSON.stringify(saved), [fields, saved]);

  // varovanie pri zatvorení / obnovení stránky s neuloženými zmenami
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setFields((f) => ({ ...f, [k]: v }));

  /** PATCH s poliami formulára (+ voliteľne zmena stavu). */
  const patch = async (extra: Record<string, unknown> = {}, okText: string = t.editor.saved) => {
    const year = fields.year.trim() ? Number(fields.year) : null;
    if (year !== null && !Number.isInteger(year)) {
      setStatus({ kind: "error", text: "Rok musí byť celé číslo." });
      return false;
    }
    setBusy(true);
    setStatus(null);
    const r = await api<{ work: AdminWork }>(`/api/admin/works/${work.id}`, {
      method: "PATCH",
      json: {
        name: fields.name,
        description: fields.description,
        group: fields.group,
        wood: fields.wood,
        materialNote: fields.materialNote,
        year,
        dimensions: fields.dimensions,
        ...extra,
      },
    });
    setBusy(false);
    if (!r.ok || !r.data) {
      setStatus({ kind: "error", text: r.error ?? t.common.error });
      return false;
    }
    setWork(r.data.work);
    const f = fieldsOf(r.data.work);
    setFields(f);
    setSaved(f);
    setStatus({ kind: "info", text: okText });
    router.refresh();
    return true;
  };

  const pickTone = async (tone: string | null) => {
    const r = await api<{ work: AdminWork }>(`/api/admin/works/${work.id}`, { method: "PATCH", json: { tone } });
    if (r.ok && r.data) setWork((w) => ({ ...w, tone: r.data!.work.tone, toneManual: r.data!.work.toneManual }));
    else setStatus({ kind: "error", text: r.error ?? t.common.error });
  };

  const remove = async () => {
    const q = t.editor.deleteConfirm.replace("{name}", work.name?.sk ?? t.works.untitled).replace("{n}", String(work.photos.length));
    if (!window.confirm(q)) return;
    setBusy(true);
    const r = await api(`/api/admin/works/${work.id}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return setStatus({ kind: "error", text: r.error ?? t.common.error });
    router.push("/admin/diela");
    router.refresh();
  };

  // Po nahratí / zmazaní / zmene poradia fotiek: router.refresh() zahodí
  // klientsku cache stránok → zoznam diel ukáže správny počet a náhľad
  // (Filip 2026-12-06: zoznam ukazoval „1 fotka" pri 3 fotkách).
  const setPhotos = (photos: AdminWork["photos"]) => {
    // Prvá fotka nahratá na dotykovom zariadení → ponúkni skok na názov
    // (na telefóne sa pole názvu automaticky nefokusuje, aby klávesnica
    // neodsunula fotky — Filip 2026-12-06).
    if (work.photos.length === 0 && photos.length > 0 && window.matchMedia("(pointer: coarse)").matches) {
      setNameHint(true);
    }
    setWork((w) => ({ ...w, photos }));
    router.refresh();
  };
  // Zverejniť sa dá až s názvom (aj neuloženým — Zverejniť ukladá aj polia)
  // a aspoň jednou fotkou.
  const canPublish = !!fields.name?.sk?.trim() && work.photos.length > 0;
  const isNew = !initial.name;
  // obal poľa „Názov" — cieľ tlačidla „Pokračovať na názov"
  const nameRef = useRef<HTMLDivElement>(null);
  const goToName = () => {
    const input = nameRef.current?.querySelector("input");
    // najprv plynulý posun (scroll-padding rešpektuje spodnú lištu),
    // potom fokus bez ďalšieho skoku → otvorí sa klávesnica
    nameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    input?.focus({ preventScroll: true });
    setNameHint(false);
  };
  const cover = work.photos[0] ?? null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/admin/diela"
        onClick={(e) => {
          if (dirty && !window.confirm(t.common.unsaved)) e.preventDefault();
        }}
        className="inline-flex min-h-11 items-center gap-2 text-ui-sm text-muted hover:text-fg"
      >
        ← {t.editor.back}
      </Link>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-ui-lg font-medium">{fields.name?.sk || t.works.new}</h1>
        <span className="rounded-full border border-line px-3 py-1 text-ui-sm text-muted">{t.status[work.status]}</span>
      </div>
      {/* Stav jasne hore (Filip 2026-12-06: po „Uložiť" čakal dielo na webe,
          ale bol to koncept). Pri verejnom diele odkaz na stránku na webe. */}
      <p
        className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-4 py-3 text-ui-sm ${
          work.status === "published" ? "border-line text-fg" : "border-accent-text/50 text-accent-text"
        }`}
      >
        {work.status === "published" ? t.editor.statusPublished : work.status === "draft" ? t.editor.statusDraft : t.editor.statusArchived}
        {work.status === "published" && (
          <a
            href={`/sk/portfolio/${work.id}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-muted"
          >
            {t.editor.viewOnSite} ↗
          </a>
        )}
      </p>

      {/* 1) fotky */}
      <section aria-labelledby="photos-h" className="mt-8">
        <h2 id="photos-h" className="mb-4 text-ui font-medium">
          {t.editor.photosTitle}
        </h2>
        <PhotoManager photos={work.photos} onChange={setPhotos} baseUrl={`/api/admin/works/${work.id}/photos`} />
        {nameHint && !fields.name?.sk?.trim() && (
          <Button variant="secondary" onClick={goToName} className="mt-4">
            {t.editor.goToName}
          </Button>
        )}
      </section>

      {/* 1b) rámovanie fotiek (fáza 4b): režim, ohnisko, náhľad všetkých miest */}
      {work.photos.length > 0 && (
        <section aria-labelledby="framing-h" className="mt-12 border-t border-line pt-8">
          <h2 id="framing-h" className="mb-2 text-ui font-medium">
            {t.framing.title}
          </h2>
          <PhotoFramingEditor
            workId={work.id}
            photos={work.photos}
            tone={work.tone}
            onChange={(p) => setWork((w) => ({ ...w, photos: w.photos.map((x) => (x.id === p.id ? p : x)) }))}
          />
        </section>
      )}

      {/* 2) údaje */}
      <section aria-labelledby="fields-h" className="mt-12 border-t border-line pt-8">
        <h2 id="fields-h" className="mb-5 text-ui font-medium">
          {t.editor.fieldsTitle}
        </h2>
        <div className="flex flex-col gap-6">
          <div ref={nameRef}>
            <I18nField label={t.editor.name} value={fields.name} onChange={(v) => set("name", v)} maxLength={200} required autoFocus={isNew} />
          </div>
          <I18nField label={t.editor.description} value={fields.description} onChange={(v) => set("description", v)} maxLength={4000} multiline />
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField label={t.editor.group} value={fields.group} onChange={(v) => set("group", v as Fields["group"])}>
              {GROUP_KEYS.map((g) => (
                <option key={g} value={g}>
                  {t.groups[g]}
                </option>
              ))}
            </SelectField>
            <SelectField label={t.editor.wood} value={fields.wood ?? ""} onChange={(v) => set("wood", v || null)}>
              <option value="">{t.editor.woodNone}</option>
              {materials.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </SelectField>
          </div>
          <Field label={t.editor.materialNote} hint={t.editor.materialNoteHint} value={fields.materialNote} maxLength={200} onChange={(e) => set("materialNote", e.target.value)} />
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.editor.year} hint={t.editor.yearHint} value={fields.year} inputMode="numeric" maxLength={4} onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))} />
            <Field label={t.editor.dimensions} hint={t.editor.dimensionsHint} value={fields.dimensions} maxLength={100} onChange={(e) => set("dimensions", e.target.value)} />
          </div>
        </div>
      </section>

      {/* 3) tón */}
      {cover && (
        <section aria-labelledby="tone-h" className="mt-12 border-t border-line pt-8">
          <h2 id="tone-h" className="mb-2 text-ui font-medium">
            {t.editor.toneTitle}
          </h2>
          <p className="mb-4 text-ui-sm text-muted">{t.editor.toneHint}</p>
          <div className="flex flex-wrap items-center gap-3">
            {cover.palette.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={work.tone === c}
                aria-label={c}
                title={c}
                onClick={() => pickTone(c)}
                className={`h-11 w-11 rounded-full border-2 transition-surface ${work.tone === c ? "border-fg" : "border-transparent hover:border-line"}`}
                style={{ backgroundColor: c }}
              />
            ))}
            <Button disabled={!work.toneManual} onClick={() => pickTone(null)}>
              {t.editor.toneReset}
            </Button>
          </div>
        </section>
      )}

      {/* 4) výrez */}
      <section aria-labelledby="cut-h" className="mt-12 border-t border-line pt-8">
        <h2 id="cut-h" className="mb-2 text-ui font-medium">
          {t.editor.cutoutTitle}
        </h2>
        {/* výrez má každá fotka zvlášť (2026-12-08); ktorá fotka je
            v hero pre ktorú tému, sa volí v admine → Domov */}
        <CutoutEditor
          workId={work.id}
          photos={work.photos}
          onChange={(photoId, c) =>
            setWork((w) => ({ ...w, photos: w.photos.map((p) => (p.id === photoId ? { ...p, cutout: c } : p)) }))
          }
        />
      </section>

      {/* 5) stav */}
      <section aria-labelledby="state-h" className="mt-12 border-t border-line pt-8 pb-6">
        <h2 id="state-h" className="mb-4 text-ui font-medium">
          {t.editor.statusNow}: {t.status[work.status]}
        </h2>
        <div className="flex flex-wrap gap-3">
          {work.status === "archived" ? (
            <>
              <Button disabled={busy} onClick={() => patch({ status: "draft" })}>
                {t.editor.restore}
              </Button>
              <Button variant="danger" disabled={busy} onClick={remove}>
                {t.editor.deleteForever}
              </Button>
            </>
          ) : (
            <Button disabled={busy} onClick={() => patch({ status: "archived" }, t.editor.savedArchived)}>
              {t.editor.archive}
            </Button>
          )}
        </div>
      </section>

      {/* spodná lišta: Uložiť + Zverejniť / Skryť (na mobile nad navigáciou) */}
      <StickyBar>
        <div aria-live="polite" className="mb-2 empty:hidden">
          {status && <Notice kind={status.kind}>{status.text}</Notice>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            disabled={busy || !dirty}
            onClick={() => patch({}, work.status === "published" ? t.editor.savedLive : work.status === "draft" ? t.editor.savedDraft : t.editor.saved)}
          >
            {busy ? t.common.saving : t.common.save}
          </Button>
          {work.status === "published" ? (
            <Button disabled={busy} onClick={() => patch({ status: "draft" })}>
              {t.editor.unpublish}
            </Button>
          ) : work.status === "draft" ? (
            <Button disabled={busy || !canPublish} onClick={() => patch({ status: "published" }, t.editor.savedPublished)}>
              {t.editor.publish}
            </Button>
          ) : null}
          {work.status === "draft" && !canPublish && <span className="text-ui-sm text-muted">{t.editor.publishNeeds}</span>}
        </div>
      </StickyBar>
    </div>
  );
}

function SelectField({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-ui-sm text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} appearance-none`}>
        {children}
      </select>
    </label>
  );
}
