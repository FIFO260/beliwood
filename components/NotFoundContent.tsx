"use client";

// Obsah 404 stránky v jazyku z URL (pozri app/[lang]/not-found.tsx).
import Link from "next/link";
import { useParams } from "next/navigation";
import { isLocale } from "@/lib/lang";

interface NotFoundTexts {
  title: string;
  text: string;
  back: string;
}

export default function NotFoundContent({
  texts,
}: {
  texts: Record<"sk" | "en" | "de" | "pl", NotFoundTexts>;
}) {
  // useParams() vráti parametre aktuálnej URL, napr. { lang: "en" }.
  const params = useParams<{ lang?: string }>();
  const lang = params.lang && isLocale(params.lang) ? params.lang : "sk";
  const t = texts[lang];

  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-fg px-6 pt-24 text-center text-canvas">
      <p className="mb-4 text-[10px] uppercase tracking-[0.25em] text-muted">404</p>
      <h1 className="mb-4 text-4xl font-bold md:text-5xl">{t.title}</h1>
      <p className="mb-10 text-sm text-fg/70">{t.text}</p>
      <Link href={`/${lang}`} className="text-sm underline underline-offset-4">
        {t.back}
      </Link>
    </section>
  );
}
