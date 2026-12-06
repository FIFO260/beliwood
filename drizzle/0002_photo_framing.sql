ALTER TABLE "work_photos" ADD COLUMN "fit" varchar(8);--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "focal_x" real DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "focal_y" real DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "work_photos" ADD COLUMN "blur_data" text;