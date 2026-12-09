CREATE TYPE "public"."group_color" AS ENUM('sage', 'teal', 'sky', 'indigo', 'plum', 'rose', 'amber', 'slate');--> statement-breakpoint
CREATE TABLE "invitation_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"color" "group_color" DEFAULT 'sage' NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invitations" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_group_id_invitation_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."invitation_groups"("id") ON DELETE set null ON UPDATE no action;