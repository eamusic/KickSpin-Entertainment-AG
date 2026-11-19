CREATE TABLE "sports_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_id" text NOT NULL,
	"sport_key" text NOT NULL,
	"league_title" text NOT NULL,
	"home_team" text NOT NULL,
	"away_team" text NOT NULL,
	"commence_time" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"odds_updated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sports_event_external_id_unique" UNIQUE("external_id"),
	CONSTRAINT "sports_event_status_valido" CHECK ("sports_event"."status" in ('upcoming','live','finished','cancelled'))
);
--> statement-breakpoint
CREATE TABLE "sports_odds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"market" text DEFAULT 'h2h' NOT NULL,
	"outcome" text NOT NULL,
	"odds_milli" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sports_odds_mayor_a_uno" CHECK ("sports_odds"."odds_milli" > 1000)
);
--> statement-breakpoint
ALTER TABLE "sports_odds" ADD CONSTRAINT "sports_odds_event_id_sports_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."sports_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sports_event_sport_time_idx" ON "sports_event" USING btree ("sport_key","commence_time");--> statement-breakpoint
CREATE UNIQUE INDEX "sports_odds_event_market_outcome_uq" ON "sports_odds" USING btree ("event_id","market","outcome");