"use client";

// ============================================================
// components/admin/MaterialsList.tsx — zoznam druhov dreva
// ============================================================
// Riadky s náhľadom kresby; nový materiál = len názov (z neho vznikne
// adresa /materialy/<kľúč>, ktorá sa potom nemení), potom editor.
// ============================================================

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import t from "@/dictionaries/admin.sk.json";
import { Button, Field, Notice, api } from "./ui";
import { plural } from "@/lib/plural";

export interface MaterialRow {
  id: number;
  key: string;
  status: "draft" | "published" | "archived";
  name: string;
  cover: string | null;
  photoCount: number;
}

export default function MaterialsList({ materials }: { materials: MaterialRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const r = await api<{ id: number }>("/api/admin/materials", { method: "POST", json: { name } });
    if (!r.ok || !r.data) {
      setBusy(false);
      return setError(r.error ?? t.common.error);
    }
    router.push(`/admin/materialy/${r.data.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-ui-lg font-medium">{t.materials.title}</h1>
      <form onSubmit={create} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label={t.materials.newName} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className="flex-1" />
        <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
          {busy ? t.materials.creating : t.materials.create}
        </Button>
      </form>
      {error && (
        <div className="mt-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
      {materials.length === 0 ? (
        <p className="mt-8 rounded-md border border-dashed border-line px-5 py-10 text-center text-muted">{t.materials.empty}</p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {materials.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/materialy/${m.id}`} className="flex min-h-20 items-center gap-4 py-3 transition-surface hover:bg-surface/60">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm bg-surface">
                  {m.cover && <Image src={m.cover} alt="" fill sizes="56px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{m.name}</span>
                  <span className="mt-0.5 block text-ui-sm text-muted">/materialy/{m.key} · {plural(t.works.photos, m.photoCount, "sk")}</span>
                </span>
                <span className={`shrink-0 rounded-full border px-3 py-1 text-ui-sm ${m.status === "published" ? "border-fg/40 text-fg" : "border-line text-muted"}`}>
                  {t.status[m.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
