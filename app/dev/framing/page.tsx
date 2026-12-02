// ============================================================
// /dev/framing — porovnanie rámovania fotky (fáza 4b) — LEN VÝVOJ
// ============================================================
// Ukáže tú istú fotku diela na všetkých 5 miestach webe, na telefóne
// a na počítači, s dvoma pozadiami pod „celou fotkou":
//   A = tón diela, B = rozmazaná kópia.
// Filip podľa toho raz a pre celý web vyberie pozadie.
//
// POISTKA: stránka sama kontroluje NODE_ENV. `next build` (preview aj
// produkcia) nastaví "production" → notFound() = 404. Nespoliehame sa
// len na to, že súbory nie sú v gite.
//
// Použitie: /dev/framing?work=<id diela>&photo=<poradie fotky od 0>
//           &fit=auto|cover|contain&fx=50&fy=50 (skúška ohniska)
// ============================================================

import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { workPhotosTable, worksTable } from "@/lib/db/schema";
import Photo from "@/components/ui/Photo";
import { PLACES, frameRatios, isAdaptive, resolveFrame, type FitSetting, type PlaceId } from "@/lib/photoFrame";
import type { PhotoFrameMeta } from "@/lib/works";

export const dynamic = "force-dynamic";

const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
// šírky náhľadov v px (pomer rámu určuje PLACES, nie šírka)
const WIDTH = { phone: 170, desktop: 340 } as const;

export default async function FramingDev({
  searchParams,
}: {
  searchParams: Promise<{ work?: string; photo?: string; fit?: string; fx?: string; fy?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const sp = await searchParams;
  let rows: { id: number; name: string; tone: string | null; photos: typeof workPhotosTable.$inferSelect[] }[] = [];
  let error: string | null = null;
  try {
    const works = await db.select().from(worksTable).orderBy(asc(worksTable.id));
    const photos = await db.select().from(workPhotosTable).orderBy(asc(workPhotosTable.sortOrder));
    rows = works
      .map((w) => ({ id: w.id, name: w.nameSk, tone: w.tone, photos: photos.filter((p) => p.workId === w.id) }))
      .filter((w) => w.photos.length);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  if (error) {
    return <main className="p-8 text-muted">Čítanie DB zlyhalo (je použitá migrácia 0002?): {error}</main>;
  }
  if (!rows.length) return <main className="p-8 text-muted">Žiadne dielo s fotkou. Nahraj perá cez /admin/diela.</main>;

  const work = rows.find((w) => String(w.id) === sp.work) ?? rows[0];
  const idx = Math.min(Math.max(Number(sp.photo) || 0, 0), work.photos.length - 1);
  const p = work.photos[idx];
  const fit: FitSetting | null = sp.fit === "cover" || sp.fit === "contain" ? sp.fit : null;
  const num = (v: string | undefined, d: number) => (v !== undefined && Number.isFinite(Number(v)) ? Number(v) : d);

  const frame: PhotoFrameMeta = {
    width: p.width,
    height: p.height,
    fit: fit ?? ((p.fit as FitSetting | null) ?? null),
    focalX: num(sp.fx, p.focalX),
    focalY: num(sp.fy, p.focalY),
    blur: p.blurData,
  };

  return (
    <main className="p-4 md:p-8">
      <h1 className="text-lg">Rámovanie fotky — porovnanie pozadí [vývoj]</h1>
      <p className="mt-1 text-muted text-sm">
        {work.name} · fotka {idx + 1}/{work.photos.length} · {p.width}×{p.height} (pomer{" "}
        {(p.width / p.height).toFixed(2)}) · režim {frame.fit ?? "auto"} · ohnisko {frame.focalX}/{frame.focalY} ·
        blur {frame.blur ? `${frame.blur.length} B` : "chýba (nahraj fotku znova)"}
      </p>
      <nav className="mt-3 flex flex-wrap gap-2 text-sm">
        {rows.flatMap((w) =>
          w.photos.map((_, i) => (
            <a key={`${w.id}-${i}`} className="underline" href={`?work=${w.id}&photo=${i}`}>
              {w.name} #{i + 1}
            </a>
          )),
        )}
      </nav>

      <div className="mt-6 overflow-x-auto">
        <table className="border-separate border-spacing-3 text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th />
              <th>Telefón · A tón</th>
              <th>Telefón · B blur</th>
              <th>Počítač · A tón</th>
              <th>Počítač · B blur</th>
            </tr>
          </thead>
          <tbody>
            {PLACE_IDS.map((place) => (
              <tr key={place} className="align-top">
                <th className="pr-2 text-left font-normal text-muted">{PLACES[place].label}</th>
                {(["phone", "desktop"] as const).flatMap((device) =>
                  (["tone", "blur"] as const).map((bg) => {
                    const ratio = frameRatios(frame, place)[device];
                    const mode = resolveFrame(frame, place, ratio).mode;
                    return (
                    <td key={`${device}-${bg}`}>
                      <div style={{ width: WIDTH[device] }}>
                        <Photo
                          src={p.url}
                          alt=""
                          soonLabel="čoskoro"
                          sizes="340px"
                          place={place}
                          frame={frame}
                          force={device}
                          background={bg}
                          tone={work.tone ?? p.palette[0] ?? null}
                          aspect={`${ratio}`}
                        />
                        <p className="mt-1 text-xs text-muted">
                          {ratio.toFixed(2)} · {mode === "contain" ? "celá fotka" : "výrez"}
                          {isAdaptive(place) ? " · tvar z fotky" : " · pevný rám"}
                        </p>
                      </div>
                    </td>
                    );
                  }),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
