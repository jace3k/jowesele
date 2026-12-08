CREATE TYPE "public"."song_dj_status" AS ENUM('new', 'planned', 'played', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."song_kind" AS ENUM('request', 'must_play', 'do_not_play');--> statement-breakpoint
CREATE TYPE "public"."song_platform" AS ENUM('spotify', 'youtube', 'tidal', 'apple_music');--> statement-breakpoint
CREATE TYPE "public"."song_source" AS ENUM('invitation', 'table', 'admin');--> statement-breakpoint
CREATE TYPE "public"."song_status" AS ENUM('pending', 'approved', 'hidden');--> statement-breakpoint
CREATE TABLE "music_moments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"label" text NOT NULL,
	"title" text,
	"artist" text,
	"link_platform" "song_platform",
	"link_id" text,
	"note" text,
	"surprise" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "song_votes" (
	"request_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "song_votes_request_id_invitation_id_pk" PRIMARY KEY("request_id","invitation_id")
);
--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "kind" "song_kind" DEFAULT 'request' NOT NULL;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "source" "song_source" DEFAULT 'invitation' NOT NULL;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "link_platform" "song_platform";--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "link_id" text;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "requester_name" text;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "dedication" text;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "status" "song_status" DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "dj_status" "song_dj_status" DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "normalized_key" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "song_requests" ADD COLUMN "flagged" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "music_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "music_moderation" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "music_public" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "music_request_limit" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "music_request_deadline" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "dj_share_token" text;--> statement-breakpoint
ALTER TABLE "song_votes" ADD CONSTRAINT "song_votes_request_id_song_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."song_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "song_votes" ADD CONSTRAINT "song_votes_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "song_requests_status_kind_idx" ON "song_requests" USING btree ("status","kind");--> statement-breakpoint
CREATE INDEX "song_requests_invitation_idx" ON "song_requests" USING btree ("invitation_id");--> statement-breakpoint
CREATE INDEX "song_requests_key_idx" ON "song_requests" USING btree ("normalized_key");--> statement-breakpoint
-- Backfill duplicate keys for rows that predate the music feature (approximate fold: the app recomputes keys on edit).
UPDATE "song_requests" SET "normalized_key" = lower(trim("title")) || '|' || lower(trim(coalesce("artist", ''))) WHERE "normalized_key" = '';
