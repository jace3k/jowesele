-- Old table-level assignments cannot map to chairs; the plan had no UI, so start empty.
DELETE FROM "seat_assignments";--> statement-breakpoint
CREATE TYPE "public"."table_shape" AS ENUM('round', 'rect');--> statement-breakpoint
CREATE TABLE "table_pieces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"table_id" uuid NOT NULL,
	"shape" "table_shape" NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"rotation" smallint DEFAULT 0 NOT NULL,
	"seats" smallint NOT NULL,
	"end_seats" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "table_pieces_rotation_chk" CHECK ("table_pieces"."rotation" in (0, 90))
);
--> statement-breakpoint
ALTER TABLE "seat_assignments" DROP CONSTRAINT "seat_assignments_table_id_tables_id_fk";
--> statement-breakpoint
ALTER TABLE "seat_assignments" ADD COLUMN "piece_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "seat_assignments" ADD COLUMN "seat" text NOT NULL;--> statement-breakpoint
ALTER TABLE "table_pieces" ADD CONSTRAINT "table_pieces_table_id_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."tables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "table_pieces_table_id_idx" ON "table_pieces" USING btree ("table_id");--> statement-breakpoint
ALTER TABLE "seat_assignments" ADD CONSTRAINT "seat_assignments_piece_id_table_pieces_id_fk" FOREIGN KEY ("piece_id") REFERENCES "public"."table_pieces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_assignments" DROP COLUMN "table_id";--> statement-breakpoint
ALTER TABLE "tables" DROP COLUMN "capacity";--> statement-breakpoint
ALTER TABLE "seat_assignments" ADD CONSTRAINT "seat_assignments_piece_seat_uq" UNIQUE("piece_id","seat");