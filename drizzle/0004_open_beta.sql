CREATE TABLE "blocklist" (
	"email" text PRIMARY KEY NOT NULL,
	"blocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"blocked_by" text NOT NULL
);
