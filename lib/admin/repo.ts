// ============================================================
// lib/admin/repo.ts — databázové operácie adminu (fáza 4)
// ============================================================
// Endpointy (app/api/admin/**) idú v poradí auth → validácia → TU →
// upratanie súborov → história. Funkcie tu nič neoverujú o
// používateľovi; dostávajú už očistené dáta (lib/admin/validate.ts).
//
// Funkcie, ktoré ruší fotku/výrez/dielo, VRACAJÚ adresy súborov na
// zmazanie — samotné zmazanie (Blob) robí endpoint až PO úspešnom
// zápise do DB (keby DB zlyhala, súbor nesmie zmiznúť).
//
// FOTKY: sortOrder 0 = hlavná fotka. Po každej zmene poradia sa čísla
// prepíšu na 0, 1, 2… a ak tón nebol vybraný ručne, nastaví sa na prvú
// farbu palety hlavnej fotky.
// ============================================================

import { and, asc, count, desc, eq, inArray, max, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import {
  materialPhotosTable,
  materialsTable,
  workPhotosTable,
  worksTable,
  type I18nText,
} from "@/lib/db/schema";
import type { CutoutPos, MaterialPatch, PhotoFraming, WorkPatch } from "./validate";
import type { ProcessedPhoto } from "./image";

export const MAX_PHOTOS = 20;

export class RepoError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

// ─── pomôcky pre texty v 4 jazykoch ────────────────────────
type Cols<P extends string> = Record<`${P}Sk` | `${P}En` | `${P}De` | `${P}Pl`, string | null>;
function toCols<P extends string>(prefix: P, t: I18nText | null): Cols<P> {
  return {
    [`${prefix}Sk`]: t?.sk ?? null,
    [`${prefix}En`]: t?.en ?? null,
    [`${prefix}De`]: t?.de ?? null,
    [`${prefix}Pl`]: t?.pl ?? null,
  } as Cols<P>;
}
export function fromCols(row: Record<string, unknown>, prefix: string): I18nText | null {
  const sk = row[`${prefix}Sk`] as string | null;
  if (!sk) return null;
  return {
    sk,
    en: (row[`${prefix}En`] as string | null) ?? null,
    de: (row[`${prefix}De`] as string | null) ?? null,
    pl: (row[`${prefix}Pl`] as string | null) ?? null,
  };
}

// ════════════════════════════════════════════════════════════
// DIELA
// ════════════════════════════════════════════════════════════

/** Zoznam pre admin: diela + hlavná fotka + počet fotiek. */
export async function listWorks() {
  const works = await db.select().from(worksTable).orderBy(desc(worksTable.updatedAt));
  if (!works.length) return [];
  const photos = await db
    .select()
    .from(workPhotosTable)
    .where(inArray(workPhotosTable.workId, works.map((w) => w.id)))
    .orderBy(asc(workPhotosTable.sortOrder));
  return works.map((w) => {
    const own = photos.filter((p) => p.workId === w.id);
    return {
      id: w.id,
      status: w.status,
      group: w.group,
      name: w.nameSk,
      year: w.year,
      cover: own[0]?.url ?? null,
      photoCount: own.length,
      updatedAt: w.updatedAt,
    };
  });
}

/** Fotka diela pre admin vrátane rámovania (fáza 4b, lib/photoFrame.ts). */
function framedPhoto(p: typeof workPhotosTable.$inferSelect) {
  return {
    id: p.id,
    url: p.url,
    width: p.width,
    height: p.height,
    palette: p.palette,
    // null = automaticky; v DB je len "cover" / "contain" alebo null
    fit: (p.fit === "cover" || p.fit === "contain" ? p.fit : null) as "cover" | "contain" | null,
    focalX: p.focalX,
    focalY: p.focalY,
    blur: p.blurData,
    // výrez pre hero patrí fotke (2026-12-08); null = fotka ho nemá
    cutout: p.cutoutUrl
      ? { url: p.cutoutUrl, x: p.cutoutX ?? 50, y: p.cutoutY ?? 50, scale: p.cutoutScale ?? 100 }
      : null,
  };
}

/** Celé dielo pre editor (texty ako objekty po jazykoch). */
export async function getWork(id: number) {
  const [w] = await db.select().from(worksTable).where(eq(worksTable.id, id));
  if (!w) return null;
  const photos = await db
    .select()
    .from(workPhotosTable)
    .where(eq(workPhotosTable.workId, id))
    .orderBy(asc(workPhotosTable.sortOrder));
  return {
    id: w.id,
    status: w.status,
    group: w.group,
    // null = koncept ešte bez názvu (nové dielo)
    name: fromCols(w, "name"),
    description: fromCols(w, "description"),
    wood: w.wood,
    materialNote: w.materialNote,
    year: w.year,
    dimensions: w.dimensions,
    tone: w.tone,
    toneManual: w.toneManual,
    // výrez už nie je na diele, ale pri každej fotke (photos[].cutout)
    photos: photos.map(framedPhoto),
    updatedAt: w.updatedAt,
  };
}
export type AdminWork = NonNullable<Awaited<ReturnType<typeof getWork>>>;

/** „Nové dielo" — koncept, do ktorého sa hneď nahrávajú fotky. */
/**
 * „Nové dielo" — koncept BEZ názvu (Filip 2026-12-06: predvyplnené
 * „Nové dielo" Matej prehliadol; prázdne pole s kurzorom je jasnejšie).
 * Zverejniť sa dá až s názvom a fotkou (validácia + repo).
 */
export async function createDraftWork(nameSk = "") {
  const [w] = await db.insert(worksTable).values({ nameSk, status: "draft" }).returning({ id: worksTable.id });
  return w.id;
}

/** Prečísluje fotky 0,1,2… a (ak nie je ručný) nastaví tón z hlavnej fotky. */
async function normalizeWorkPhotos(workId: number) {
  const photos = await db
    .select()
    .from(workPhotosTable)
    .where(eq(workPhotosTable.workId, workId))
    .orderBy(asc(workPhotosTable.sortOrder), asc(workPhotosTable.id));
  for (const [i, p] of photos.entries()) {
    if (p.sortOrder !== i) await db.update(workPhotosTable).set({ sortOrder: i }).where(eq(workPhotosTable.id, p.id));
  }
  const [w] = await db.select({ toneManual: worksTable.toneManual }).from(worksTable).where(eq(worksTable.id, workId));
  if (w && !w.toneManual) {
    await db
      .update(worksTable)
      .set({ tone: photos[0]?.palette[0] ?? null })
      .where(eq(worksTable.id, workId));
  }
}

/**
 * Úprava diela. Vráti adresy súborov, ktoré treba po zápise zmazať
 * (napr. odstránený výrez).
 */
export async function updateWork(id: number, patch: WorkPatch): Promise<{ deleteUrls: string[] }> {
  const [w] = await db.select().from(worksTable).where(eq(worksTable.id, id));
  if (!w) throw new RepoError("Dielo neexistuje.", 404);
  const photos = await db.select().from(workPhotosTable).where(eq(workPhotosTable.workId, id));
  const set: Partial<typeof worksTable.$inferInsert> = { updatedAt: new Date() };
  const deleteUrls: string[] = [];

  if (patch.status) {
    // zverejniť sa dá len dielo s názvom a aspoň jednou fotkou
    if (patch.status === "published" && !photos.length) throw new RepoError("Na zverejnenie treba aspoň jednu fotku.");
    // názov: buď prichádza v tej istej požiadavke, alebo už je uložený
    // (nové dielo začína bez názvu — nesmie sa zverejniť bez neho)
    const nameSk = patch.name?.sk ?? w.nameSk;
    if (patch.status === "published" && !nameSk?.trim()) throw new RepoError("Na zverejnenie treba názov.");
    set.status = patch.status;
  }
  if (patch.group) set.group = patch.group;
  if (patch.name) Object.assign(set, toCols("name", patch.name));
  if ("description" in patch) Object.assign(set, toCols("description", patch.description ?? null));
  if ("wood" in patch) set.wood = patch.wood ?? null;
  if ("materialNote" in patch) set.materialNote = patch.materialNote ?? null;
  if ("year" in patch) set.year = patch.year ?? null;
  if ("dimensions" in patch) set.dimensions = patch.dimensions ?? null;
  if ("tone" in patch) {
    if (patch.tone === null) {
      // Reset → prvá farba hlavnej fotky
      const cover = [...photos].sort((a, b) => a.sortOrder - b.sortOrder)[0];
      set.tone = cover?.palette[0] ?? null;
      set.toneManual = false;
    } else {
      // len farba z palety niektorej fotky tohto diela (nie ľubovoľná)
      const allowed = photos.some((p) => p.palette.includes(patch.tone!));
      if (!allowed) throw new RepoError("Farba musí byť z palety fotky.");
      set.tone = patch.tone;
      set.toneManual = true;
    }
  }
  await db.update(worksTable).set(set).where(eq(worksTable.id, id));
  return { deleteUrls };
}

/** Natrvalo zmazať — LEN archivované dielo. Vráti súbory na zmazanie. */
export async function deleteWork(id: number): Promise<{ name: string; deleteUrls: string[] }> {
  const [w] = await db.select().from(worksTable).where(eq(worksTable.id, id));
  if (!w) throw new RepoError("Dielo neexistuje.", 404);
  if (w.status !== "archived") throw new RepoError("Natrvalo sa dá zmazať len dielo v archíve.");
  const photos = await db
    .select({ url: workPhotosTable.url, cutout: workPhotosTable.cutoutUrl })
    .from(workPhotosTable)
    .where(eq(workPhotosTable.workId, id));
  await db.delete(worksTable).where(eq(worksTable.id, id)); // fotky zmaže CASCADE
  // fotky, ich výrezy a zmrazený starý výrez diela (works.cutout_url);
  // deleteFiles aj tak nezmaže súbor, na ktorý ešte niečo ukazuje
  const urls = [...photos.flatMap((p) => [p.url, p.cutout]), w.cutoutUrl].filter((u): u is string => !!u);
  return { name: w.nameSk, deleteUrls: [...new Set(urls)] };
}

/** Počet fotiek diela (limit 20 sa kontroluje PRED nahraním). */
export async function workPhotoCount(workId: number) {
  const [r] = await db.select({ n: count() }).from(workPhotosTable).where(eq(workPhotosTable.workId, workId));
  return r?.n ?? 0;
}

export async function workExists(id: number) {
  const [w] = await db.select({ id: worksTable.id, name: worksTable.nameSk }).from(worksTable).where(eq(worksTable.id, id));
  return w ?? null;
}

/** Pridá spracovanú fotku na koniec; prvá fotka = hlavná (aj tón). */
export async function addWorkPhoto(workId: number, p: ProcessedPhoto) {
  const [m] = await db.select({ m: max(workPhotosTable.sortOrder) }).from(workPhotosTable).where(eq(workPhotosTable.workId, workId));
  const [row] = await db
    .insert(workPhotosTable)
    .values({ workId, url: p.url, width: p.width, height: p.height, palette: p.palette, blurData: p.blurData, sortOrder: (m?.m ?? -1) + 1 })
    .returning();
  await normalizeWorkPhotos(workId);
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
  return framedPhoto(row);
}

/**
 * Rámovanie jednej fotky (Auto / Výrez / Celá fotka + ohnisko).
 * Fotka MUSÍ patriť dielu z adresy (inak 404) — ID fotky z klienta
 * samo osebe nestačí.
 */
export async function setWorkPhotoFraming(workId: number, photoId: number, f: PhotoFraming) {
  const [row] = await db
    .update(workPhotosTable)
    .set({ fit: f.fit, focalX: f.focalX, focalY: f.focalY })
    .where(and(eq(workPhotosTable.id, photoId), eq(workPhotosTable.workId, workId)))
    .returning();
  if (!row) throw new RepoError("Fotka neexistuje.", 404);
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
  return framedPhoto(row);
}

/** Nové poradie fotiek: zoznam MUSÍ obsahovať presne všetky fotky diela. */
export async function reorderWorkPhotos(workId: number, order: number[]) {
  const photos = await db.select({ id: workPhotosTable.id }).from(workPhotosTable).where(eq(workPhotosTable.workId, workId));
  const ids = new Set(photos.map((p) => p.id));
  if (order.length !== ids.size || !order.every((id) => ids.has(id))) throw new RepoError("Poradie nesedí s fotkami diela.");
  for (const [i, id] of order.entries()) {
    await db.update(workPhotosTable).set({ sortOrder: i }).where(eq(workPhotosTable.id, id));
  }
  await normalizeWorkPhotos(workId);
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
}

/** Zmaže fotku z DB; vráti adresy jej súborov — fotka + výrez (zmaže endpoint). */
export async function deleteWorkPhoto(workId: number, photoId: number): Promise<string[]> {
  const [p] = await db
    .delete(workPhotosTable)
    .where(and(eq(workPhotosTable.id, photoId), eq(workPhotosTable.workId, workId)))
    .returning({ url: workPhotosTable.url, cutout: workPhotosTable.cutoutUrl });
  if (!p) throw new RepoError("Fotka neexistuje.", 404);
  // ak ručne vybraný tón pochádzal z tejto fotky, už nemá oporu → automaticky
  const [w] = await db.select({ tone: worksTable.tone }).from(worksTable).where(eq(worksTable.id, workId));
  const rest = await db.select({ palette: workPhotosTable.palette }).from(workPhotosTable).where(eq(workPhotosTable.workId, workId));
  if (w?.tone && !rest.some((r) => r.palette.includes(w.tone!))) {
    await db.update(worksTable).set({ toneManual: false }).where(eq(worksTable.id, workId));
  }
  await normalizeWorkPhotos(workId);
  // bez fotky nemôže byť dielo verejné → späť do konceptu
  if (!rest.length) await db.update(worksTable).set({ status: "draft" }).where(and(eq(worksTable.id, workId), eq(worksTable.status, "published")));
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
  // Fotka už nemôže byť v hero žiadnej témy: Domov ju pri čítaní nenájde
  // a hero použije hlavnú fotku diela (lib/homeData.ts) → netreba meniť
  // nastavenia tu.
  return [p.url, p.cutout].filter((u): u is string => !!u);
}

// ─── Výrez pre hero (2026-12-08: patrí FOTKE, predtým dielu) ────

/** Fotka diela (overí, že patrí dielu z adresy — ID z klienta nestačí). */
async function workPhoto(workId: number, photoId: number) {
  const [p] = await db
    .select()
    .from(workPhotosTable)
    .where(and(eq(workPhotosTable.id, photoId), eq(workPhotosTable.workId, workId)));
  if (!p) throw new RepoError("Fotka neexistuje.", 404);
  return p;
}

/**
 * Nový výrez fotky: uloží adresu a predvolenú polohu; vráti starý súbor
 * na zmazanie. Predvolená poloha podľa tvaru výrezu:
 *  - rovnaký pomer strán ako fotka → výrez je na ROVNAKOM PLÁTNE (predmet
 *    vyrezaný priamo z fotky, napr. hero-pero-luka-vyrez.png) → sedí
 *    presne pri strede 50 / 50 a šírke 100 %,
 *  - inak (orezaný predmet, napr. z galérie mobilu) → stred trochu nižšie
 *    a 45 % šírky ako doteraz; doladí sa v náhľade.
 */
export async function setPhotoCutout(workId: number, photoId: number, cut: { url: string; width: number; height: number }) {
  const p = await workPhoto(workId, photoId);
  const sameCanvas = Math.abs(cut.width / cut.height - p.width / p.height) < 0.01;
  const pos = sameCanvas ? { x: 50, y: 50, scale: 100 } : { x: 50, y: 60, scale: 45 };
  await db
    .update(workPhotosTable)
    .set({ cutoutUrl: cut.url, cutoutX: pos.x, cutoutY: pos.y, cutoutScale: pos.scale })
    .where(eq(workPhotosTable.id, photoId));
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
  return { old: p.cutoutUrl, cutout: { url: cut.url, ...pos } };
}

/**
 * Poloha výrezu (pos) alebo jeho odstránenie (null). Vráti súbory na
 * zmazanie a novú podobu výrezu pre editor.
 */
export async function patchPhotoCutout(workId: number, photoId: number, pos: CutoutPos | null) {
  const p = await workPhoto(workId, photoId);
  if (pos === null) {
    await db
      .update(workPhotosTable)
      .set({ cutoutUrl: null, cutoutX: null, cutoutY: null, cutoutScale: null })
      .where(eq(workPhotosTable.id, photoId));
    await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
    return { deleteUrls: p.cutoutUrl ? [p.cutoutUrl] : [], cutout: null };
  }
  if (!p.cutoutUrl) throw new RepoError("Najprv nahraj výrez.");
  await db
    .update(workPhotosTable)
    .set({ cutoutX: pos.x, cutoutY: pos.y, cutoutScale: pos.scale })
    .where(eq(workPhotosTable.id, photoId));
  await db.update(worksTable).set({ updatedAt: new Date() }).where(eq(worksTable.id, workId));
  return { deleteUrls: [], cutout: { url: p.cutoutUrl, ...pos } };
}

/**
 * Fotky, ktoré sa dajú dať do hero: existujú a patria ZVEREJNENÉMU dielu.
 * Vráti množinu platných id (nastavenia Domov ich overia pred uložením).
 */
export async function publishedPhotoIds(ids: number[]) {
  if (!ids.length) return new Set<number>();
  const rows = await db
    .select({ id: workPhotosTable.id })
    .from(workPhotosTable)
    .innerJoin(worksTable, eq(worksTable.id, workPhotosTable.workId))
    .where(and(inArray(workPhotosTable.id, ids), eq(worksTable.status, "published")));
  return new Set(rows.map((r) => r.id));
}

/** Zverejnené diela pre výber v nastaveniach domova. */
export async function publishedWorkIds(ids: number[]) {
  if (!ids.length) return new Set<number>();
  const rows = await db
    .select({ id: worksTable.id })
    .from(worksTable)
    .where(and(inArray(worksTable.id, ids), eq(worksTable.status, "published")));
  return new Set(rows.map((r) => r.id));
}

// ════════════════════════════════════════════════════════════
// MATERIÁLY (rovnaký vzor ako diela, bez výrezu a tónu)
// ════════════════════════════════════════════════════════════

export async function listMaterials() {
  const mats = await db.select().from(materialsTable).orderBy(asc(materialsTable.sortOrder), asc(materialsTable.nameSk));
  if (!mats.length) return [];
  const photos = await db
    .select()
    .from(materialPhotosTable)
    .where(inArray(materialPhotosTable.materialId, mats.map((m) => m.id)))
    .orderBy(asc(materialPhotosTable.sortOrder));
  return mats.map((m) => {
    const own = photos.filter((p) => p.materialId === m.id);
    return { id: m.id, key: m.key, status: m.status, name: m.nameSk, cover: own[0]?.url ?? null, photoCount: own.length, sortOrder: m.sortOrder };
  });
}

export async function getMaterial(id: number) {
  const [m] = await db.select().from(materialsTable).where(eq(materialsTable.id, id));
  if (!m) return null;
  const photos = await db
    .select()
    .from(materialPhotosTable)
    .where(eq(materialPhotosTable.materialId, id))
    .orderBy(asc(materialPhotosTable.sortOrder));
  return {
    id: m.id,
    key: m.key,
    status: m.status,
    name: fromCols(m, "name")!,
    character: fromCols(m, "character"),
    text: fromCols(m, "text"),
    sortOrder: m.sortOrder,
    photos: photos.map((p) => ({ id: p.id, url: p.url, width: p.width, height: p.height, palette: p.palette })),
  };
}

export async function createMaterial(nameSk: string, key: string) {
  const [dup] = await db.select({ id: materialsTable.id }).from(materialsTable).where(eq(materialsTable.key, key));
  if (dup) throw new RepoError("Materiál s týmto názvom už existuje.", 409);
  const [m] = await db.insert(materialsTable).values({ key, nameSk, status: "draft" }).returning({ id: materialsTable.id });
  return m.id;
}

export async function updateMaterial(id: number, patch: MaterialPatch) {
  const [m] = await db.select({ id: materialsTable.id }).from(materialsTable).where(eq(materialsTable.id, id));
  if (!m) throw new RepoError("Materiál neexistuje.", 404);
  const set: Partial<typeof materialsTable.$inferInsert> = { updatedAt: new Date() };
  if (patch.status) set.status = patch.status;
  if (patch.name) Object.assign(set, toCols("name", patch.name));
  if ("character" in patch) Object.assign(set, toCols("character", patch.character ?? null));
  if ("text" in patch) Object.assign(set, toCols("text", patch.text ?? null));
  if (patch.sortOrder !== undefined) set.sortOrder = patch.sortOrder;
  await db.update(materialsTable).set(set).where(eq(materialsTable.id, id));
}

export async function deleteMaterial(id: number) {
  const [m] = await db.select().from(materialsTable).where(eq(materialsTable.id, id));
  if (!m) throw new RepoError("Materiál neexistuje.", 404);
  if (m.status !== "archived") throw new RepoError("Natrvalo sa dá zmazať len materiál v archíve.");
  const photos = await db.select({ url: materialPhotosTable.url }).from(materialPhotosTable).where(eq(materialPhotosTable.materialId, id));
  await db.delete(materialsTable).where(eq(materialsTable.id, id));
  return { name: m.nameSk, deleteUrls: photos.map((p) => p.url) };
}

export async function materialExists(id: number) {
  const [m] = await db.select({ id: materialsTable.id, name: materialsTable.nameSk }).from(materialsTable).where(eq(materialsTable.id, id));
  return m ?? null;
}

export async function materialPhotoCount(materialId: number) {
  const [r] = await db.select({ n: count() }).from(materialPhotosTable).where(eq(materialPhotosTable.materialId, materialId));
  return r?.n ?? 0;
}

async function normalizeMaterialPhotos(materialId: number) {
  const photos = await db
    .select({ id: materialPhotosTable.id, sortOrder: materialPhotosTable.sortOrder })
    .from(materialPhotosTable)
    .where(eq(materialPhotosTable.materialId, materialId))
    .orderBy(asc(materialPhotosTable.sortOrder), asc(materialPhotosTable.id));
  for (const [i, p] of photos.entries()) {
    if (p.sortOrder !== i) await db.update(materialPhotosTable).set({ sortOrder: i }).where(eq(materialPhotosTable.id, p.id));
  }
}

export async function addMaterialPhoto(materialId: number, p: ProcessedPhoto) {
  const [m] = await db
    .select({ m: max(materialPhotosTable.sortOrder) })
    .from(materialPhotosTable)
    .where(eq(materialPhotosTable.materialId, materialId));
  const [row] = await db
    .insert(materialPhotosTable)
    .values({ materialId, url: p.url, width: p.width, height: p.height, palette: p.palette, sortOrder: (m?.m ?? -1) + 1 })
    .returning();
  await db.update(materialsTable).set({ updatedAt: new Date() }).where(eq(materialsTable.id, materialId));
  return { id: row.id, url: row.url, width: row.width, height: row.height, palette: row.palette };
}

export async function reorderMaterialPhotos(materialId: number, order: number[]) {
  const photos = await db
    .select({ id: materialPhotosTable.id })
    .from(materialPhotosTable)
    .where(eq(materialPhotosTable.materialId, materialId));
  const ids = new Set(photos.map((p) => p.id));
  if (order.length !== ids.size || !order.every((id) => ids.has(id))) throw new RepoError("Poradie nesedí s fotkami.");
  for (const [i, id] of order.entries()) {
    await db.update(materialPhotosTable).set({ sortOrder: i }).where(eq(materialPhotosTable.id, id));
  }
}

export async function deleteMaterialPhoto(materialId: number, photoId: number) {
  const [p] = await db
    .delete(materialPhotosTable)
    .where(and(eq(materialPhotosTable.id, photoId), eq(materialPhotosTable.materialId, materialId)))
    .returning({ url: materialPhotosTable.url });
  if (!p) throw new RepoError("Fotka neexistuje.", 404);
  await normalizeMaterialPhotos(materialId);
  return p.url;
}

/** Všetky adresy súborov, ktoré databáza používa (pre „Vyčistiť nepoužité"). */
export async function allReferencedUrls(): Promise<Set<string>> {
  const rows = await db.execute<{ url: string | null }>(sql`
    select url from work_photos
    union all select url from material_photos
    union all select cutout_url from work_photos
    -- zmrazený starý výrez diela (záloha do overenia produkcie) — jeho
    -- súbory sa nesmú zmazať, kým stĺpec existuje
    union all select cutout_url from works
    union all select img from products
    union all select img from portfolio_items
    union all select img from wood_products
    union all select about->>'img' from homepage_settings
    union all select content->>'portraitUrl' from homepage_settings`);
  return new Set(rows.map((r) => r.url).filter((u): u is string => !!u));
}
