-- ============================================================
-- 0000_baseline.sql — VÝCHODISKOVÝ STAV DATABÁZY (fáza 4, 2026-12-02)
-- ============================================================
-- Schéma bola doteraz nahraná cez `drizzle-kit push` (bez migrácií).
-- Tento súbor len ZAZNAMENÁVA existujúce tabuľky — NIKDY sa nespúšťa
-- (tabuľky už existujú, CREATE by zlyhal). Po potvrdení zálohy sa
-- iba označí ako použitý: scripts/db-baseline.ts (npm run db:baseline).
-- Ďalšie migrácie (0001_…) už idú normálne cez npm run db:migrate.
-- ============================================================
CREATE TYPE "public"."order_status" AS ENUM('new', 'confirmed', 'shipped', 'done');--> statement-breakpoint
CREATE TYPE "public"."product_category" AS ENUM('nábytok', 'doplnky', 'kuchyňa');--> statement-breakpoint
CREATE TYPE "public"."wood_category" AS ENUM('hodiny', 'stoly', 'konferencny-stol', 'postele', 'kniznice', 'doska-umyvadlo', 'forsty', 'monolity', 'hranoly', 'priecne-rezy', 'korene', 'atyp');--> statement-breakpoint
CREATE TYPE "public"."wood_species" AS ENUM('Dub', 'Buk', 'Čerešňa', 'Orech', 'Orech americký', 'Dub bahenný', 'Suar', 'Oliva');--> statement-breakpoint
CREATE TYPE "public"."wood_state" AS ENUM('Čerstvé', 'Vzduchosuché', 'Sušené v sušičke');--> statement-breakpoint
CREATE TYPE "public"."wood_surface" AS ENUM('Bez povrchovej úpravy', 'Zrovnané na CNC');--> statement-breakpoint
CREATE TABLE "homepage_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"featured_wood_ids" json NOT NULL,
	"showcase_product_ids" json NOT NULL,
	"stats" json NOT NULL,
	"about" json NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"status" "order_status" DEFAULT 'new' NOT NULL,
	"customer_name" varchar(200) NOT NULL,
	"email" varchar(200) NOT NULL,
	"phone" varchar(50),
	"street" varchar(200) NOT NULL,
	"city" varchar(100) NOT NULL,
	"zip" varchar(20) NOT NULL,
	"note" text,
	"items" json NOT NULL,
	"total" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"img" text NOT NULL,
	"category" varchar(100) NOT NULL,
	"wood_species" varchar(100) NOT NULL,
	"year" integer NOT NULL,
	"description" text NOT NULL,
	"featured" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"sku" varchar(20) NOT NULL,
	"name" varchar(200) NOT NULL,
	"price" integer NOT NULL,
	"category" "product_category" NOT NULL,
	"img" text NOT NULL,
	"description" text NOT NULL,
	"material" varchar(200) NOT NULL,
	"dimensions" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wood_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"species" "wood_species" NOT NULL,
	"label" varchar(200) NOT NULL,
	"thickness" integer NOT NULL,
	"width" integer NOT NULL,
	"length" integer NOT NULL,
	"moisture" integer NOT NULL,
	"state" "wood_state" NOT NULL,
	"surface" "wood_surface" NOT NULL,
	"category" "wood_category" NOT NULL,
	"price" integer NOT NULL,
	"in_stock" boolean DEFAULT true NOT NULL,
	"natural_edge" boolean DEFAULT false NOT NULL,
	"img" text NOT NULL,
	"description" text NOT NULL
);
