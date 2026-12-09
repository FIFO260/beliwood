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
  serial, integer, varchar, text, boolean, timestamp, json, real, index, date, primaryKey,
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
  // FÁZA 4: nový obsah domovskej stránky v jednom overenom objekte
  // (lib/admin/validate.ts → validateHomeContent). null = ešte nenastavené
  // → stránka použije zálohu (slovník, najnovšie diela). Staré stĺpce
  // vyššie sa už nepoužívajú; zmažú sa pri ďalšom upratovaní DB.
  content:            json("content").$type<HomeContent>(),
});

// ════════════════════════════════════════════════════════════
// FÁZA 4 — admin pre dvoch ľudí, diela, fotky, materiály
// (docs/plans/faza-4.md). Staré tabuľky vyššie ostávajú, kým sa
// dáta nepresunú a neoveria; nič sa nemaže.
// ════════════════════════════════════════════════════════════

/** Text v 4 jazykoch: slovenčina povinná, ostatné voliteľné (null = použije sa SK). */
export type I18nText = { sk: string; en?: string | null; de?: string | null; pl?: string | null };

/** Fotka v hero pre každú tému (id z work_photos; null = predvolené). */
export type HeroPhotos = { original: number | null; dark: number | null; light: number | null };

/** Obsah domovskej stránky (homepage_settings.content). */
export type HomeContent = {
  heroWorkId: number | null;          // dielo v hero (null = najnovšie vybrané)
  // Fotka v hero podľa témy (2026-12-08). Prázdna téma → hlavná fotka
  // diela heroWorkId (správanie pred touto zmenou). Staršie uložené
  // nastavenia toto pole nemajú → pri čítaní ho doplní
  // normalizeHomeContent (lib/admin/validate.ts).
  heroPhotos: HeroPhotos;
  selectedWorkIds: number[];          // „Vybrané práce", max 5, v poradí
  intro: I18nText | null;             // úvodný odsek (null = slovník)
  about: { p1: I18nText | null; p2: I18nText | null };
  portraitUrl: string | null;         // portrét — LEN so súhlasom (lib/author.ts)
};

// Stav diela/materiálu: koncept (nevidno na webe) → verejné → archív
export const publishStatusEnum = pgEnum("publish_status", ["draft", "published", "archived"]);

// 4 skupiny portfólia (lib/categories.ts)
export const workGroupEnum = pgEnum("work_group", ["nabytok", "doplnky", "objekty", "material"]);

// ─── Prihlásenie ────────────────────────────────────────────

// ADMIN_USERS — dva účty (Filip, Matej). Heslo NIKDY v čitateľnej
// podobe: scrypt hash so soľou (lib/auth/password.ts).
export const adminUsersTable = pgTable("admin_users", {
  id:                 serial("id").primaryKey(),
  username:           varchar("username", { length: 60 }).notNull().unique(),
  passwordHash:       text("password_hash").notNull(),
  // účet vytvorený skriptom si pri prvom prihlásení musí zmeniť heslo
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  createdAt:          timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt:        timestamp("last_login_at", { withTimezone: true }),
});

// ADMIN_SESSIONS — prihlásenia. id = SHA-256 tokenu z cookie; samotný
// token v DB nie je (keby DB unikla, cookie sa z nej nedá zložiť).
export const adminSessionsTable = pgTable("admin_sessions", {
  id:         varchar("id", { length: 64 }).primaryKey(),
  userId:     integer("user_id").notNull().references(() => adminUsersTable.id, { onDelete: "cascade" }),
  createdAt:  timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt:  timestamp("expires_at", { withTimezone: true }).notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  // len „Chrome · Android" — pre zoznam zariadení v Účte, nie celý reťazec
  userAgent:  varchar("user_agent", { length: 80 }),
}, (t) => [index("admin_sessions_user_idx").on(t.userId)]);

// LOGIN_ATTEMPTS — limit pokusov o prihlásenie, spoločný pre všetky
// inštancie servera (predtým len v pamäti jednej inštancie).
// key = SHA-256 z IP (so soľou) alebo z mena — IP sa neukladá.
export const loginAttemptsTable = pgTable("login_attempts", {
  key:         varchar("key", { length: 64 }).primaryKey(),
  count:       integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).defaultNow().notNull(),
});

// ACTIVITY_LOG — kto čo zmenil (90 dní, potom sa maže)
export const activityLogTable = pgTable("activity_log", {
  id:        serial("id").primaryKey(),
  userId:    integer("user_id").references(() => adminUsersTable.id, { onDelete: "set null" }),
  action:    varchar("action", { length: 40 }).notNull(),   // create, update, publish, archive, delete, login…
  entity:    varchar("entity", { length: 40 }).notNull(),   // work, material, settings, account
  entityId:  integer("entity_id"),
  label:     varchar("label", { length: 200 }),             // napr. názov diela v čase zmeny
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("activity_log_created_idx").on(t.createdAt)]);

// ─── Diela ──────────────────────────────────────────────────

// WORKS — JEDNA tabuľka pre všetky diela (nahrádza portfolio_items
// aj products). Texty: SK povinné, ostatné jazyky voliteľné.
export const worksTable = pgTable("works", {
  id:            serial("id").primaryKey(),
  status:        publishStatusEnum("status").notNull().default("draft"),
  group:         workGroupEnum("group").notNull().default("objekty"),
  nameSk:        varchar("name_sk", { length: 200 }).notNull(),
  nameEn:        varchar("name_en", { length: 200 }),
  nameDe:        varchar("name_de", { length: 200 }),
  namePl:        varchar("name_pl", { length: 200 }),
  descriptionSk: text("description_sk"),
  descriptionEn: text("description_en"),
  descriptionDe: text("description_de"),
  descriptionPl: text("description_pl"),
  wood:          varchar("wood", { length: 60 }),          // kľúč materiálu, napr. „orech"
  // voľný text k materiálu, napr. „Dub subfosílny + kov" (keď druh nie
  // je v materiáloch alebo dielo kombinuje viac materiálov)
  materialNote:  varchar("material_note", { length: 200 }),
  year:          integer("year"),
  dimensions:    varchar("dimensions", { length: 100 }),
  // tón diela (#rrggbb) — z palety hlavnej fotky; toneManual = vybral človek
  tone:          varchar("tone", { length: 7 }),
  toneManual:    boolean("tone_manual").notNull().default(false),
  // ZMRAZENÉ (2026-12-08): výrez pre hero bol pôvodne na diele. Od
  // migrácie 0003 je výrez na FOTKE (work_photos.cutout_*) — hodnoty sa
  // skopírovali na hlavnú fotku diela. Tieto stĺpce sa už nečítajú ani
  // nezapisujú; ostávajú ako záloha, kým sa produkcia neoverí. Potom ich
  // zmaže samostatná migrácia (Filip). Súbory, na ktoré ukazujú, sa
  // dovtedy nemažú (lib/admin/repo.ts → allReferencedUrls).
  cutoutUrl:     text("cutout_url"),
  cutoutX:       real("cutout_x"),
  cutoutY:       real("cutout_y"),
  cutoutScale:   real("cutout_scale"),
  // pôvod pri presune zo starých tabuliek (staré adresy → 308)
  legacySource:  varchar("legacy_source", { length: 20 }),  // "products" | "portfolio_items"
  legacyId:      integer("legacy_id"),
  createdAt:     timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt:     timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("works_status_idx").on(t.status)]);

/** 5 farieb vypočítaných z fotky (lib/photoColor.ts) */
export type Palette = string[];

// WORK_PHOTOS — viac fotiek na dielo; sortOrder 0 = hlavná fotka
export const workPhotosTable = pgTable("work_photos", {
  id:        serial("id").primaryKey(),
  workId:    integer("work_id").notNull().references(() => worksTable.id, { onDelete: "cascade" }),
  url:       text("url").notNull(),
  width:     integer("width").notNull(),
  height:    integer("height").notNull(),
  palette:   json("palette").$type<Palette>().notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  // Fáza 4b — rámovanie fotky (lib/photoFrame.ts):
  // fit: null/"auto" = automaticky, "cover" = výrez, "contain" = celá fotka
  fit:       varchar("fit", { length: 8 }),
  // ohnisko výrezu v % fotky (0–100); predvolene stred
  focalX:    real("focal_x").notNull().default(50),
  focalY:    real("focal_y").notNull().default(50),
  // malá (~32 px) rozmazaná kópia ako data URI — pozadie pod „celou fotkou"
  blurData:  text("blur_data"),
  // VÝREZ PRE HERO (2026-12-08, predtým na diele): priehľadné PNG na
  // rovnakom plátne ako táto fotka + poloha a veľkosť v % fotky. Každá
  // fotka môže mať vlastný → hero v každej téme (Pôvodná / Tmavá /
  // Svetlá) môže ukázať inú fotku diela aj s jej výrezom.
  cutoutUrl:   text("cutout_url"),
  cutoutX:     real("cutout_x"),       // stred výrezu, % šírky fotky
  cutoutY:     real("cutout_y"),       // stred výrezu, % výšky fotky
  cutoutScale: real("cutout_scale"),   // šírka výrezu, % šírky fotky
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("work_photos_work_idx").on(t.workId)]);

// ─── Materiály ──────────────────────────────────────────────

// MATERIALS — jeden riadok = jeden druh dreva (nahrádza katalógové
// wood_products; bez cien, rozmerov a skladu — web nič nepredáva)
export const materialsTable = pgTable("materials", {
  id:          serial("id").primaryKey(),
  key:         varchar("key", { length: 60 }).notNull().unique(),  // „dub-bahenny"
  status:      publishStatusEnum("status").notNull().default("draft"),
  nameSk:      varchar("name_sk", { length: 100 }).notNull(),
  nameEn:      varchar("name_en", { length: 100 }),
  nameDe:      varchar("name_de", { length: 100 }),
  namePl:      varchar("name_pl", { length: 100 }),
  characterSk: varchar("character_sk", { length: 80 }),
  characterEn: varchar("character_en", { length: 80 }),
  characterDe: varchar("character_de", { length: 80 }),
  characterPl: varchar("character_pl", { length: 80 }),
  textSk:      text("text_sk"),
  textEn:      text("text_en"),
  textDe:      text("text_de"),
  textPl:      text("text_pl"),
  sortOrder:   integer("sort_order").notNull().default(0),
  // staré ID z wood_products (adresy /materialy/107 → 308)
  legacyIds:   json("legacy_ids").$type<number[]>().notNull().default([]),
  createdAt:   timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const materialPhotosTable = pgTable("material_photos", {
  id:         serial("id").primaryKey(),
  materialId: integer("material_id").notNull().references(() => materialsTable.id, { onDelete: "cascade" }),
  url:        text("url").notNull(),
  width:      integer("width").notNull(),
  height:     integer("height").notNull(),
  palette:    json("palette").$type<Palette>().notNull(),
  sortOrder:  integer("sort_order").notNull().default(0),
  createdAt:  timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("material_photos_material_idx").on(t.materialId)]);

// ─── Štatistiky návštev (fáza 5) ────────────────────────────

// Hrubý typ zariadenia — odvodený z User-Agent na serveri, UA sa NEUKLADÁ.
export const deviceEnum = pgEnum("device_type", ["mobile", "tablet", "desktop"]);

// PAGE_STATS_DAILY — LEN súhrnné počty zobrazení (Filip 2026-12-08, právne
// rozhodnutie): deň × stránka × jazyk × zariadenie → počet. Žiadny
// odtlačok návštevníka, IP ani UA, žiadne surové riadky — z počtu sa nedá
// zistiť, kto stránku videl. Každé zobrazenie je upsert „views + 1".
// Uchováva sa 13 mesiacov (lib/stats/queries.ts → pruneStats).
export const pageStatsDailyTable = pgTable("page_stats_daily", {
  day:    date("day", { mode: "string" }).notNull(),      // deň v čase Europe/Bratislava
  path:   varchar("path", { length: 120 }).notNull(),     // bez jazyka, napr. "/portfolio/12"
  lang:   varchar("lang", { length: 2 }).notNull(),
  device: deviceEnum("device").notNull(),
  workId: integer("work_id").references(() => worksTable.id, { onDelete: "set null" }),
  views:  integer("views").notNull().default(1),
}, (t) => [
  primaryKey({ columns: [t.day, t.path, t.lang, t.device] }),
  index("page_stats_daily_day_idx").on(t.day),
]);
