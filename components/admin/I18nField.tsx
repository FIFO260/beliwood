"use client";

// ============================================================
// components/admin/I18nField.tsx — text v 4 jazykoch (SK EN DE PL)
// ============================================================
// Filip 2026-12-02: slovenčina povinná, ostatné jazyky voliteľné —
// keď je preklad prázdny, web ukáže slovenský text. Jedno pole a nad
// ním záložky jazykov (na mobile by 4 polia pod sebou zbytočne
// zaberali miesto). Bodka pri záložke = jazyk je vyplnený.
// ============================================================

import { useEffect, useId, useRef, useState } from "react";
import t from "@/dictionaries/admin.sk.json";
import type { I18nText } from "@/lib/db/schema";
import { inputClass } from "./ui";

const LANGS = ["sk", "en", "de", "pl"] as const;
type Lang = (typeof LANGS)[number];

export default function I18nField({
  label,
  value,
  onChange,
  multiline = false,
  maxLength,
  required = false,
  autoFocus = false,
}: {
  label: string;
  value: I18nText | null;
  onChange: (v: I18nText | null) => void;
  multiline?: boolean;
  maxLength: number;
  required?: boolean;
  /** kurzor hneď do poľa (nové dielo bez názvu) — len pri myši, nie na dotyku */
  autoFocus?: boolean;
}) {
  const [lang, setLang] = useState<Lang>("sk");
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const current = (value?.[lang] as string | null | undefined) ?? "";

  const set = (text: string) => {
    const next = { sk: value?.sk ?? "", en: value?.en ?? null, de: value?.de ?? null, pl: value?.pl ?? null, [lang]: text };
    // úplne prázdne (aj SK) = null
    const empty = LANGS.every((l) => !(next[l] ?? "").trim());
    onChange(empty ? null : (next as I18nText));
  };

  // Fokus po načítaní, ale NIE na dotykovom zariadení (pointer: coarse):
  // na telefóne by sa otvorila klávesnica a stránka by preskočila fotky,
  // hoci postup je „najprv fotky" (Filip 2026-12-06). Preto nie atribút
  // autoFocus (ten nevie o zariadení), ale efekt po pripojení v prehliadači.
  useEffect(() => {
    if (!autoFocus || window.matchMedia("(pointer: coarse)").matches) return;
    inputRef.current?.focus();
    // len raz pri pripojení — nechceme kradnúť fokus pri ďalších zmenách
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-ui-sm text-muted">
          {label}
          {required && lang === "sk" ? " *" : ""}
        </label>
        <div role="tablist" aria-label={t.langs.label} className="flex gap-1">
          {LANGS.map((l) => {
            const filled = !!(value?.[l] as string | null | undefined)?.trim();
            return (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={lang === l}
                onClick={() => setLang(l)}
                className={`relative min-h-9 min-w-11 rounded-full px-3 text-ui-sm transition-surface ${
                  lang === l ? "bg-fg text-canvas" : "text-muted hover:text-fg"
                }`}
              >
                {t.langs[l]}
                {filled && lang !== l && (
                  <span aria-hidden className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-accent-text" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      {multiline ? (
        <textarea
          id={id}
          value={current}
          maxLength={maxLength}
          rows={6}
          lang={lang}
          onChange={(e) => set(e.target.value)}
          className={`${inputClass} h-auto min-h-36 py-3 leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          value={current}
          maxLength={maxLength}
          lang={lang}
          ref={inputRef}
          onChange={(e) => set(e.target.value)}
          className={inputClass}
        />
      )}
      {lang !== "sk" && <p className="mt-2 text-ui-sm text-muted">{t.langs.optional}</p>}
    </div>
  );
}
