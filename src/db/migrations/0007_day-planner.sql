CREATE TABLE "crew_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"phone" text,
	"email" text,
	"admin_note" text,
	"show_as_contact" boolean DEFAULT false NOT NULL,
	"token" text NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crew_members_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "schedule_item_crew" (
	"schedule_item_id" uuid NOT NULL,
	"crew_member_id" uuid NOT NULL,
	CONSTRAINT "schedule_item_crew_schedule_item_id_crew_member_id_pk" PRIMARY KEY("schedule_item_id","crew_member_id")
);
--> statement-breakpoint
DROP INDEX "schedule_items_event_idx";--> statement-breakpoint
ALTER TABLE "schedule_items" ADD COLUMN "starts_at" timestamp with time zone;--> statement-breakpoint
-- Backfill: the event's Warsaw day + the old wall-clock time; a time earlier
-- than the event's own start belongs to the next day (oczepiny at 00:00).
UPDATE "schedule_items" si SET "starts_at" = (
	((e."starts_at" AT TIME ZONE 'Europe/Warsaw')::date
		+ CASE WHEN si."time" < (e."starts_at" AT TIME ZONE 'Europe/Warsaw')::time
			THEN 1 ELSE 0 END
		+ si."time") AT TIME ZONE 'Europe/Warsaw'
) FROM "events" e WHERE e."id" = si."event_id";--> statement-breakpoint
ALTER TABLE "schedule_items" ALTER COLUMN "starts_at" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "schedule_items" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "schedule_items" ADD COLUMN "private_note" text;--> statement-breakpoint
ALTER TABLE "schedule_items" ADD COLUMN "visible_to_guests" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "schedule_item_crew" ADD CONSTRAINT "schedule_item_crew_schedule_item_id_schedule_items_id_fk" FOREIGN KEY ("schedule_item_id") REFERENCES "public"."schedule_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_item_crew" ADD CONSTRAINT "schedule_item_crew_crew_member_id_crew_members_id_fk" FOREIGN KEY ("crew_member_id") REFERENCES "public"."crew_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "schedule_item_crew_member_idx" ON "schedule_item_crew" USING btree ("crew_member_id");--> statement-breakpoint
CREATE INDEX "schedule_items_event_starts_idx" ON "schedule_items" USING btree ("event_id","starts_at");