"use client";

// ============================================================
// components/admin/MaterialEditor.tsx — úprava druhu dreva
// ============================================================
// Rovnaký vzor ako editor diela: fotky kresby (ukladajú sa hneď),
// názov / charakter / popis v SK + voliteľných jazykoch (Uložiť),
// stav (zverejniť, skryť, archív, zmazať natrvalo len z archívu).
// Bez ceny, rozmerov, vlhkosti a skladu (web nič nepredáva).
// ============================================================

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import type { I18nText } from "@/lib/db/schema";
import PhotoManager, { type AdminPhoto } from "./PhotoManager";
import I18nField from "./I18nField";
import { Button, Notice, api } from "./ui";

export interface AdminMaterial {
  id: number;
  key: string;
  status: "draft" | "published" | "archived";
  name: I18nText;
  character: I18nText | null;
  text: I18nText | null;
  photos: AdminPhoto[];
}

type Fields = { name: I18nText | null; character: I18nText | null; text: I18nText | null };
const fieldsOf = (m: AdminMaterial): Fields => ({ name: m.name, character: m.character, text: m.text });

export default function MaterialEditor({ initial }: { initial: AdminMaterial }) {
  const router = useRouter();
  const [mat, setMat] = useState(initial);
  const [fields, setFields] = useState(() => fieldsOf(initial));
  const [saved, setSaved] = useState(() => fieldsOf(initial));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const dirty = useMemo(() => JSON.stringify(fields) !== JSON.stringify(saved), [fields, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const patch = async (extra: Record<string, unknown> = {}, okText: string = t.editor.saved) => {
    setBusy(true);
    setStatus(null);
    const r = await api<{ material: AdminMaterial }>(`/api/admin/materials/${mat.id}`, { method: "PATCH", json: { ...fields, ...extra } });
    setBusy(false);
    if (!r.ok || !r.data) return setStatus({ kind: "error", text: r.error ?? t.common.error });
    setMat(r.data.material);
    const f = fieldsOf(r.data.material);
    setFields(f);
    setSaved(f);
    setStatus({ kind: "info", text: okText });
    router.refresh();
  };

  const remove = async () => {
    const q = t.materials.deleteConfirm.replace("{name}", mat.name.sk).replace("{n}", String(mat.photos.length));
    if (!window.confirm(q)) return;
    const r = await api(`/api/admin/materials/${mat.id}`, { method: "DELETE" });
    if (!r.ok) return setStatus({ kind: "error", text: r.error ?? t.common.error });
    router.push("/admin/materialy");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/admin/materialy"
        onClick={(e) => {
          if (dirty && !window.confirm(t.common.unsaved)) e.preventDefault();
        }}
        className="inline-flex min-h-11 items-center gap-2 text-ui-sm text-muted hover:text-fg"
      >
        ← {t.materials.back}
      </Link>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-ui-lg font-medium">{fields.name?.sk || mat.name.sk}</h1>
        <span className="rounded-full border border-line px-3 py-1 text-ui-sm text-muted">{t.status[mat.status]}</span>
      </div>
      <p className="mt-1 text-ui-sm text-muted">
        {t.materials.address}: /materialy/{mat.key}
      </p>

      <section aria-labelledby="mphotos-h" className="mt-8">
        <h2 id="mphotos-h" className="mb-1 text-ui font-medium">
          {t.materials.photosTitle}
        </h2>
        <p className="mb-4 text-ui-sm text-muted">{t.materials.photosHint}</p>
        <PhotoManager photos={mat.photos} onChange={(photos) => setMat((m) => ({ ...m, photos }))} baseUrl={`/api/admin/materials/${mat.id}/photos`} />
      </section>

      <section aria-labelledby="mfields-h" className="mt-12 border-t border-line pt-8">
        <h2 id="mfields-h" className="mb-5 text-ui font-medium">
          {t.editor.fieldsTitle}
        </h2>
        <div className="flex flex-col gap-6">
          <I18nField label={t.materials.name} value={fields.name} onChange={(v) => setFields((f) => ({ ...f, name: v }))} maxLength={100} required />
          <I18nField label={t.materials.character} value={fields.character} onChange={(v) => setFields((f) => ({ ...f, character: v }))} maxLength={80} />
          <I18nField label={t.materials.text} value={fields.text} onChange={(v) => setFields((f) => ({ ...f, text: v }))} maxLength={4000} multiline />
        </div>
      </section>

      <section aria-labelledby="mstate-h" className="mt-12 border-t border-line pt-8 pb-6">
        <h2 id="mstate-h" className="mb-4 text-ui font-medium">
          {t.editor.statusNow}: {t.status[mat.status]}
        </h2>
        <div className="flex flex-wrap gap-3">
          {mat.status === "archived" ? (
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

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur-md md:bottom-0 md:mx-0 md:rounded-md md:border">
        <div aria-live="polite" className="mb-2 empty:hidden">
          {status && <Notice kind={status.kind}>{status.text}</Notice>}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" disabled={busy || !dirty} onClick={() => patch()}>
            {busy ? t.common.saving : t.common.save}
          </Button>
          {mat.status === "published" ? (
            <Button disabled={busy} onClick={() => patch({ status: "draft" })}>
              {t.editor.unpublish}
            </Button>
          ) : mat.status === "draft" ? (
            <Button disabled={busy} onClick={() => patch({ status: "published" }, t.editor.savedPublished)}>
              {t.editor.publish}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
