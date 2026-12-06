ALTER TABLE "invitations" ADD COLUMN "default_needs_accommodation" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "invitations" ADD COLUMN "default_accommodation_nights" text;