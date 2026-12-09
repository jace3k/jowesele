CREATE TABLE "invitation_subgroups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"color" "group_color" DEFAULT 'sage' NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invitations" ADD COLUMN "subgroup_id" uuid;--> statement-breakpoint
ALTER TABLE "invitations" ADD COLUMN "board_order" smallint;--> statement-breakpoint
ALTER TABLE "invitation_subgroups" ADD CONSTRAINT "invitation_subgroups_group_id_invitation_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."invitation_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_subgroup_id_invitation_subgroups_id_fk" FOREIGN KEY ("subgroup_id") REFERENCES "public"."invitation_subgroups"("id") ON DELETE set null ON UPDATE no action;