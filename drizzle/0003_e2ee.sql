CREATE TABLE "pairings" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"device_id" text NOT NULL,
	"device_pub" text NOT NULL,
	"eph_pub" text,
	"wrapped" text,
	"approved_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_keys" ALTER COLUMN "wrapped_dek" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_keys" ALTER COLUMN "kek_version" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "records" ADD COLUMN "ipa_result" text;--> statement-breakpoint
ALTER TABLE "user_keys" ADD COLUMN "key_id" text;--> statement-breakpoint
ALTER TABLE "user_keys" ADD COLUMN "recovery_wrapped" text;--> statement-breakpoint
ALTER TABLE "user_keys" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "pairings_user_idx" ON "pairings" USING btree ("user_id");