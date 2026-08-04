// ============================================================
// lib/db/schema.ts — SCHÉMA DATABÁZY
// ============================================================
// Toto je "mapa" celej databázy. Každý pgTable() = jedna
// tabuľka v Postgres. Drizzle Kit z tohto súboru vie
// automaticky vygenerovať SQL (CREATE TABLE, ALTER TABLE...).
//
// pgEnum = Postgres typ s pevne danými hodnotami.
// Postgres ho overuje na úrovni DB — nie je možné uložiť
// hodnotu ktorá nie je v zozname.
// ============================================================

import {
  pgTable, pgEnum,
  serial, integer, varchar, text, boolean, timestamp, json,
} from "drizzle-orm/pg-core";

// ─── ENUMY ──────────────────────────────────────────────────

export const productCategoryEnum = pgEnum("product_category", [
  "nábytok", "doplnky", "kuchyňa",
]);

export const woodSpeciesEnum = pgEnum("wood_species", [
  "Dub", "Buk", "Čerešňa", "Orech", "Orech americký",
  "Dub bahenný", "Suar", "Oliva",
]);

export const woodSurfaceEnum = pgEnum("wood_surface", [
  "Bez povrchovej úpravy", "Zrovnané na CNC",
]);

export const woodStateEnum = pgEnum("wood_state", [
  "Čerstvé", "Vzduchosuché", "Sušené v sušičke",
]);

export const woodCategoryEnum = pgEnum("wood_category", [
  "hodiny", "stoly", "konferencny-stol", "postele", "kniznice",
  "doska-umyvadlo", "forsty", "monolity", "hranoly",
  "priecne-rezy", "korene", "atyp",
]);

// Stav objednávky — životný cyklus: new → confirmed → shipped → done
export const orderStatusEnum = pgEnum("order_status", [
  "new", "confirmed", "shipped", "done",
]);

// ─── TABUĽKY ────────────────────────────────────────────────

// PRODUCTS — klasické produkty (nábytok, doplnky, kuchyňa)
// serial("id") = auto-increment celé číslo, Postgres ho vygeneruje sám
export const productsTable = pgTable("products", {
  id:          serial("id").primaryKey(),
  sku:         varchar("sku", { length: 20 }).notNull(),
  name:        varchar("name", { length: 200 }).notNull(),
  price:       integer("price").notNull(),               // v EUR
  category:    productCategoryEnum("category").notNull(),
  img:         text("img").notNull(),
  description: text("description").notNull(),
  material:    varchar("material", { length: 200 }).notNull(),
  dimensions:  varchar("dimensions", { length: 100 }).notNull(),
});

// WOOD_PRODUCTS — dosky, hranoly, monolity...
export const woodProductsTable = pgTable("wood_products", {
  id:          serial("id").primaryKey(),
  species:     woodSpeciesEnum("species").notNull(),
  label:       varchar("label", { length: 200 }).notNull(),
  thickness:   integer("thickness").notNull(),           // mm
  width:       integer("width").notNull(),               // mm (priemerná šírka)
  length:      integer("length").notNull(),              // mm
  moisture:    integer("moisture").notNull(),            // % vlhkosť
  state:       woodStateEnum("state").notNull(),
  surface:     woodSurfaceEnum("surface").notNull(),
  category:    woodCategoryEnum("category").notNull(),
  price:       integer("price").notNull(),               // € / ks
  // boolean stĺpce — true/false, v Postgres uložené ako BOOLEAN
  inStock:     boolean("in_stock").notNull().default(true),
  naturalEdge: boolean("natural_edge").notNull().default(false),
  img:         text("img").notNull(),
  description: text("description").notNull(),
});

// PORTFOLIO_ITEMS — galéria realizácií
export const portfolioItemsTable = pgTable("portfolio_items", {
  id:          serial("id").primaryKey(),
  name:        varchar("name", { length: 200 }).notNull(),
  img:         text("img").notNull(),
  category:    varchar("category", { length: 100 }).notNull(),
  // woodSpecies v JS = wood_species v DB (Drizzle mapuje camelCase ↔ snake_case)
  woodSpecies: varchar("wood_species", { length: 100 }).notNull(),
  year:        integer("year").notNull(),
  description: text("description").notNull(),
  featured:    boolean("featured").default(false),
});

// ORDERS — objednávky zákazníkov
// json("items") — pole položiek košíka ukladáme ako JSON.
// Alternatíva: samostatná tabuľka order_items s cudzím kľúčom (FK).
// Pre jednoduchosť JSON stĺpec postačí.
export const ordersTable = pgTable("orders", {
  id:           serial("id").primaryKey(),
  // defaultNow() = Postgres automaticky vyplní aktuálny čas pri INSERT
  createdAt:    timestamp("created_at").defaultNow().notNull(),
  status:       orderStatusEnum("status").notNull().default("new"),
  customerName: varchar("customer_name", { length: 200 }).notNull(),
  email:        varchar("email", { length: 200 }).notNull(),
  phone:        varchar("phone", { length: 50 }),        // null ak nevyplnené
  street:       varchar("street", { length: 200 }).notNull(),
  city:         varchar("city", { length: 100 }).notNull(),
  zip:          varchar("zip", { length: 20 }).notNull(),
  note:         text("note"),
  // $type<...>() = iba pre TypeScript — hovorí aký tvar má JSON pri čítaní
  items:        json("items").$type<Array<{
    product: { name: string; price: number; sku?: string; img?: string };
    quantity: number;
  }>>().notNull(),
  total:        integer("total").notNull(),
});

// HOMEPAGE_SETTINGS — nastavenia úvodnej stránky (vždy len 1 riadok, id=1)
// Polia čísel a vnorený objekt ukladáme ako JSON.
export const homepageSettingsTable = pgTable("homepage_settings", {
  id:                 integer("id").primaryKey(),
  featuredWoodIds:    json("featured_wood_ids").$type<number[]>().notNull(),
  showcaseProductIds: json("showcase_product_ids").$type<number[]>().notNull(),
  stats:              json("stats").$type<number[]>().notNull(),
  about:              json("about").$type<{
    badge: string; title: string; p1: string; p2: string; link: string; img: string;
  }>().notNull(),
});
