CREATE TYPE "public"."device_type" AS ENUM('mobile', 'tablet', 'desktop');--> statement-breakpoint
CREATE TABLE "page_stats_daily" (
	"day" date NOT NULL,
	"path" varchar(120) NOT NULL,
	"lang" varchar(2) NOT NULL,
	"device" "device_type" NOT NULL,
	"work_id" integer,
	"views" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "page_stats_daily_day_path_lang_device_pk" PRIMARY KEY("day","path","lang","device")
);
--> statement-breakpoint
ALTER TABLE "page_stats_daily" ADD CONSTRAINT "page_stats_daily_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "page_stats_daily_day_idx" ON "page_stats_daily" USING btree ("day");