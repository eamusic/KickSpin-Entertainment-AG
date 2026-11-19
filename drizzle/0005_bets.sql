CREATE TABLE "bet_leg" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"market" text NOT NULL,
	"outcome" text NOT NULL,
	"odds_milli" integer NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	CONSTRAINT "bet_leg_status_valido" CHECK ("bet_leg"."status" in ('open','won','lost','void'))
);
--> statement-breakpoint
CREATE TABLE "bet_ticket" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"request_id" text NOT NULL,
	"type" text NOT NULL,
	"stake" bigint NOT NULL,
	"total_odds_milli" bigint NOT NULL,
	"potential_payout" bigint NOT NULL,
	"payout" bigint DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "bet_ticket_type_valido" CHECK ("bet_ticket"."type" in ('single','combo')),
	CONSTRAINT "bet_ticket_status_valido" CHECK ("bet_ticket"."status" in ('open','won','lost','void')),
	CONSTRAINT "bet_ticket_stake_positivo" CHECK ("bet_ticket"."stake" > 0)
);
--> statement-breakpoint
ALTER TABLE "bet_leg" ADD CONSTRAINT "bet_leg_ticket_id_bet_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."bet_ticket"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_leg" ADD CONSTRAINT "bet_leg_event_id_sports_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."sports_event"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_ticket" ADD CONSTRAINT "bet_ticket_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bet_leg_ticket_idx" ON "bet_leg" USING btree ("ticket_id");--> statement-breakpoint
CREATE INDEX "bet_leg_event_idx" ON "bet_leg" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bet_ticket_user_request_uq" ON "bet_ticket" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "bet_ticket_user_created_idx" ON "bet_ticket" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "bet_ticket_status_idx" ON "bet_ticket" USING btree ("status");