// ============================================================
// lib/db.ts — DATABÁZOVÉ FUNKCIE (Drizzle + Neon Postgres)
// ============================================================
// Tento súbor exportuje rovnaké funkcie ako pred migráciou
// (getProducts, saveProducts, addOrder...) — zvyšok projektu
// sa NEMUSÍ meniť. Len vnútri teraz používame Drizzle ORM
// namiesto čítania JSON súborov.
//
// Drizzle ORM = "query builder" — píšeme TypeScript, on
// to preloží na SQL. Žiadne "magic strings", full type safety.
// ============================================================

import { db } from "./db/index";
import {
  productsTable,
  woodProductsTable,
  portfolioItemsTable,
  ordersTable,
  homepageSettingsTable,
} from "./db/schema";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { Product } from "./products";
import type { WoodProduct } from "./wood";
import type { PortfolioItem } from "./portfolio";
import type { OrderPayload, OrderItem } from "./orderEmail";

// ─── TYPY ───────────────────────────────────────────────────
// Rovnaké ako pred migráciou — externý kód ich stále importuje odtiaľto.

export type OrderStatus = "new" | "confirmed" | "shipped" | "done";

export interface Order extends OrderPayload {
  id: number;
  createdAt: string; // ISO string, napr. "2024-08-03T10:00:00.000Z"
  status: OrderStatus;
}

export interface HomepageSettings {
  featuredWoodIds: number[];
  showcaseProductIds: number[];
  stats: number[];
  about: {
    badge: string;
    title: string;
    p1: string;
    p2: string;
    link: string;
    img: string;
  };
}

const defaultHomepageSettings: HomepageSettings = {
  featuredWoodIds: [],
  showcaseProductIds: [],
  stats: [10, 5, 100, 200],
  about: { badge: "", title: "", p1: "", p2: "", link: "", img: "" },
};

// ─── HELPER ─────────────────────────────────────────────────

/** Po zmene dát prestav statické stránky (ISR cache). */
function revalidatePublic() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // mimo request scope (build čas) — nevadí
  }
}

// ─── PRODUCTS ───────────────────────────────────────────────
// Predtým sme mali len saveProducts(celyZoznam) — pri KAŽDEJ
// zmene (aj úprave jedného produktu) sa vymazala CELÁ tabuľka
// a znova vložila. Fungovalo to, ale zbytočne to zaťažovalo DB
// a ID sme si počítali ručne v JS (maxId + 1) namiesto toho,
// aby ich generoval Postgres (serial) — pri súbežných zmenách
// mohlo dôjsť ku kolízii ID. Teraz máme cielené funkcie, ktoré
// menia/mažú len jeden konkrétny riadok.

/**
 * Načíta všetky produkty z DB zoradené podľa id.
 * db.select().from(productsTable) = SELECT * FROM products ORDER BY id
 */
export async function getProducts(): Promise<Product[]> {
  try {
    const rows = await db.select().from(productsTable).orderBy(productsTable.id);
    return rows as Product[];
  } catch (e) {
    console.error("getProducts zlyhala:", e);
    // Fallback: vrátime statické dáta z products.ts
    const { products } = await import("./products");
    return products;
  }
}

/**
 * Produkty BEZ statickej zálohy — pre verejné stránky portfólia.
 * PREČO: záloha v getProducts() vracia ukážkové produkty z products.ts
 * (vymyslené názvy a popisy). Tie sa na verejnom webe nesmú objaviť ako
 * Matejova práca (CLAUDE.md: nevymýšľať). Pri výpadku DB táto funkcia
 * vyhodí chybu a stránka cez lib/safe.ts ukáže pokojnú poznámku.
 */
export async function getProductRows(): Promise<Product[]> {
  const rows = await db.select().from(productsTable).orderBy(productsTable.id);
  return rows as Product[];
}

/** Nájde jeden produkt podľa id — používa sa napr. pri UPDATE, aby sme vedeli starý obrázok. */
export async function getProductById(id: number): Promise<Product | null> {
  const [row] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  return (row as Product) ?? null;
}

/** Pridá nový produkt. Postgres sám vygeneruje "id" (serial). */
export async function addProduct(data: Omit<Product, "id">): Promise<Product> {
  const [row] = await db.insert(productsTable).values(data).returning();
  revalidatePublic();
  return row as Product;
}

/** Upraví jeden produkt podľa id (cielený UPDATE, nie prepis celej tabuľky). */
export async function updateProduct(
  id: number,
  data: Partial<Omit<Product, "id">>,
): Promise<Product | null> {
  const [row] = await db.update(productsTable).set(data).where(eq(productsTable.id, id)).returning();
  revalidatePublic();
  return (row as Product) ?? null;
}

/** Vymaže jeden produkt podľa id. Vráti vymazaný riadok (kvôli zmazaniu jeho obrázka). */
export async function deleteProduct(id: number): Promise<Product | null> {
  const [row] = await db.delete(productsTable).where(eq(productsTable.id, id)).returning();
  revalidatePublic();
  return (row as Product) ?? null;
}

// ─── WOOD PRODUCTS ──────────────────────────────────────────

export async function getWoodProducts(): Promise<WoodProduct[]> {
  const rows = await db.select().from(woodProductsTable).orderBy(woodProductsTable.id);
  return rows as unknown as WoodProduct[];
}

export async function getWoodProductById(id: number): Promise<WoodProduct | null> {
  const [row] = await db.select().from(woodProductsTable).where(eq(woodProductsTable.id, id));
  return (row as unknown as WoodProduct) ?? null;
}

export async function addWoodProduct(data: Omit<WoodProduct, "id">): Promise<WoodProduct> {
  const [row] = await db.insert(woodProductsTable).values(data).returning();
  revalidatePublic();
  return row as unknown as WoodProduct;
}

export async function updateWoodProduct(
  id: number,
  data: Partial<Omit<WoodProduct, "id">>,
): Promise<WoodProduct | null> {
  const [row] = await db.update(woodProductsTable).set(data).where(eq(woodProductsTable.id, id)).returning();
  revalidatePublic();
  return (row as unknown as WoodProduct) ?? null;
}

export async function deleteWoodProduct(id: number): Promise<WoodProduct | null> {
  const [row] = await db.delete(woodProductsTable).where(eq(woodProductsTable.id, id)).returning();
  revalidatePublic();
  return (row as unknown as WoodProduct) ?? null;
}

// ─── PORTFOLIO ──────────────────────────────────────────────

export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  const rows = await db.select().from(portfolioItemsTable).orderBy(portfolioItemsTable.id);
  return rows as unknown as PortfolioItem[];
}

export async function getPortfolioItemById(id: number): Promise<PortfolioItem | null> {
  const [row] = await db.select().from(portfolioItemsTable).where(eq(portfolioItemsTable.id, id));
  return (row as unknown as PortfolioItem) ?? null;
}

export async function addPortfolioItem(data: Omit<PortfolioItem, "id">): Promise<PortfolioItem> {
  const [row] = await db.insert(portfolioItemsTable).values(data).returning();
  revalidatePublic();
  return row as unknown as PortfolioItem;
}

export async function updatePortfolioItem(
  id: number,
  data: Partial<Omit<PortfolioItem, "id">>,
): Promise<PortfolioItem | null> {
  const [row] = await db.update(portfolioItemsTable).set(data).where(eq(portfolioItemsTable.id, id)).returning();
  revalidatePublic();
  return (row as unknown as PortfolioItem) ?? null;
}

export async function deletePortfolioItem(id: number): Promise<PortfolioItem | null> {
  const [row] = await db.delete(portfolioItemsTable).where(eq(portfolioItemsTable.id, id)).returning();
  revalidatePublic();
  return (row as unknown as PortfolioItem) ?? null;
}

// ─── HOMEPAGE SETTINGS ──────────────────────────────────────

export async function getHomepageSettings(): Promise<HomepageSettings> {
  // Čítame riadok s id=1 (jediný riadok v tabuľke)
  // try/catch: ak Neon má cold-start alebo sieťový výpadok, vrátime defaults
  try {
    const rows = await db
      .select()
      .from(homepageSettingsTable)
      .where(eq(homepageSettingsTable.id, 1));

    if (rows.length === 0) return defaultHomepageSettings;

    const r = rows[0];
    return {
      featuredWoodIds:    (r.featuredWoodIds as number[])  ?? [],
      showcaseProductIds: (r.showcaseProductIds as number[]) ?? [],
      stats:              (r.stats as number[])             ?? [10, 5, 100, 200],
      about:              (r.about as HomepageSettings["about"]) ?? defaultHomepageSettings.about,
    };
  } catch (e) {
    console.error("getHomepageSettings zlyhala:", e);
    return defaultHomepageSettings;
  }
}

export async function saveHomepageSettings(settings: HomepageSettings): Promise<void> {
  // INSERT ... ON CONFLICT DO UPDATE = "upsert"
  // Ak riadok s id=1 neexistuje → vloží ho.
  // Ak existuje → aktualizuje hodnoty.
  await db
    .insert(homepageSettingsTable)
    .values({ id: 1, ...settings })
    .onConflictDoUpdate({
      target: homepageSettingsTable.id,
      set: {
        featuredWoodIds:    settings.featuredWoodIds,
        showcaseProductIds: settings.showcaseProductIds,
        stats:              settings.stats,
        about:              settings.about,
      },
    });
  revalidatePublic();
}

// ─── ORDERS ─────────────────────────────────────────────────

/**
 * Načíta všetky objednávky zoradené od najnovšej (DESC).
 * desc(ordersTable.createdAt) = ORDER BY created_at DESC
 */
export async function getOrders(): Promise<Order[]> {
  const rows = await db
    .select()
    .from(ordersTable)
    .orderBy(desc(ordersTable.createdAt));

  return rows.map((r) => ({
    id:        r.id,
    createdAt: r.createdAt.toISOString(), // Date objekt → ISO string
    status:    r.status,
    // customerName v DB → name v TypeScript interface (OrderPayload)
    name:      r.customerName,
    email:     r.email,
    phone:     r.phone ?? undefined,
    street:    r.street,
    city:      r.city,
    zip:       r.zip,
    note:      r.note ?? undefined,
    items:     r.items as OrderItem[],
    total:     r.total,
  }));
}

/**
 * Uloží zmenený zoznam objednávok.
 * Volá sa pri: zmene statusu objednávky, mazaní objednávky.
 *
 * NEPOUŽÍVAME delete+insert (to by resetovalo auto-increment sekvenciu).
 * Namiesto toho: smart diff — čo chýba → DELETE, čo ostalo → UPDATE status.
 */
export async function saveOrders(orders: Order[]): Promise<void> {
  await db.transaction(async (tx) => {
    // Načítaj aktuálne ID z DB
    const existing = await tx
      .select({ id: ordersTable.id })
      .from(ordersTable);
    const existingIds = new Set(existing.map((r) => r.id));
    const newIds      = new Set(orders.map((o) => o.id));

    // Vymaž objednávky ktoré nie sú v novom zozname (DELETE)
    for (const id of existingIds) {
      if (!newIds.has(id)) {
        await tx.delete(ordersTable).where(eq(ordersTable.id, id));
      }
    }

    // Aktualizuj status existujúcich objednávok (UPDATE)
    for (const order of orders) {
      if (existingIds.has(order.id)) {
        await tx
          .update(ordersTable)
          .set({ status: order.status })
          .where(eq(ordersTable.id, order.id));
      }
    }
    // Nové objednávky sa NEVKLADAJÚ tu — na to je addOrder()
  });
}

/**
 * Pridá novú objednávku.
 * Postgres sám vygeneruje id (serial) a created_at (defaultNow).
 * .returning() = vráti vložený riadok vrátane vygenerovaného id.
 */
export async function addOrder(payload: OrderPayload): Promise<Order> {
  const [inserted] = await db
    .insert(ordersTable)
    .values({
      customerName: payload.name,
      email:        payload.email,
      phone:        payload.phone,
      street:       payload.street,
      city:         payload.city,
      zip:          payload.zip,
      note:         payload.note,
      items:        payload.items,
      total:        payload.total,
      status:       "new",
    })
    .returning(); // ← vráti celý vložený riadok

  return {
    id:        inserted.id,
    createdAt: inserted.createdAt.toISOString(),
    status:    inserted.status,
    name:      inserted.customerName,
    email:     inserted.email,
    phone:     inserted.phone ?? undefined,
    street:    inserted.street,
    city:      inserted.city,
    zip:       inserted.zip,
    note:      inserted.note ?? undefined,
    items:     inserted.items as OrderItem[],
    total:     inserted.total,
  };
}
