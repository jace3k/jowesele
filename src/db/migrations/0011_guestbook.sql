CREATE TYPE "public"."guestbook_source" AS ENUM('invitation', 'table', 'admin');--> statement-breakpoint
CREATE TYPE "public"."guestbook_status" AS ENUM('pending', 'approved', 'hidden');--> statement-breakpoint
CREATE TABLE "guestbook_hearts" (
	"entry_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guestbook_hearts_entry_id_invitation_id_pk" PRIMARY KEY("entry_id","invitation_id")
);
--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "source" "guestbook_source" DEFAULT 'invitation' NOT NULL;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "prompt" text;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "signature" text;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "status" "guestbook_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "flagged" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "pinned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "couple_reply" text;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "replied_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "sealed_until" date;--> statement-breakpoint
ALTER TABLE "guestbook_entries" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "guestbook_moderation" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "guestbook_public" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "guestbook_table_writing" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "guestbook_hearts" ADD CONSTRAINT "guestbook_hearts_entry_id_guestbook_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."guestbook_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestbook_hearts" ADD CONSTRAINT "guestbook_hearts_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guestbook_status_created_idx" ON "guestbook_entries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "guestbook_invitation_idx" ON "guestbook_entries" USING btree ("invitation_id");--> statement-breakpoint
UPDATE "guestbook_entries" SET "status" = CASE WHEN "approved" THEN 'approved'::"guestbook_status" ELSE 'pending'::"guestbook_status" END, "approved_at" = CASE WHEN "approved" THEN "updated_at" END;
