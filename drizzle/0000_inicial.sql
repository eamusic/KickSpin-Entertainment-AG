CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"type" text NOT NULL,
	"amount" bigint NOT NULL,
	"balance_after" bigint NOT NULL,
	"reference" text NOT NULL,
	"meta" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_amount_no_cero" CHECK ("ledger_entry"."amount" <> 0)
);
--> statement-breakpoint
CREATE TABLE "wallet" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"currency" text DEFAULT 'EUR' NOT NULL,
	"balance" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_balance_no_negativo" CHECK ("wallet"."balance" >= 0),
	CONSTRAINT "wallet_moneda_valida" CHECK ("wallet"."currency" in ('EUR','CHF','USD'))
);
--> statement-breakpoint
CREATE TABLE "casino_round" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_round_id" text NOT NULL,
	"game_id" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"bet_amount" bigint NOT NULL,
	"win_amount" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "casino_round_status_valido" CHECK ("casino_round"."status" in ('open','settled','rolled_back'))
);
--> statement-breakpoint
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
	"result_outcome" text,
	"finished_at" timestamp with time zone,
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
CREATE TABLE "admin_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"target_id" text,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entry" ADD CONSTRAINT "ledger_entry_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet" ADD CONSTRAINT "wallet_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_round" ADD CONSTRAINT "casino_round_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sports_odds" ADD CONSTRAINT "sports_odds_event_id_sports_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."sports_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_leg" ADD CONSTRAINT "bet_leg_ticket_id_bet_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."bet_ticket"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_leg" ADD CONSTRAINT "bet_leg_event_id_sports_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."sports_event"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_ticket" ADD CONSTRAINT "bet_ticket_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_wallet_reference_uq" ON "ledger_entry" USING btree ("wallet_id","reference");--> statement-breakpoint
CREATE INDEX "ledger_wallet_created_idx" ON "ledger_entry" USING btree ("wallet_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_user_currency_uq" ON "wallet" USING btree ("user_id","currency");--> statement-breakpoint
CREATE UNIQUE INDEX "casino_round_provider_round_uq" ON "casino_round" USING btree ("provider","provider_round_id");--> statement-breakpoint
CREATE INDEX "casino_round_user_created_idx" ON "casino_round" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "sports_event_sport_time_idx" ON "sports_event" USING btree ("sport_key","commence_time");--> statement-breakpoint
CREATE UNIQUE INDEX "sports_odds_event_market_outcome_uq" ON "sports_odds" USING btree ("event_id","market","outcome");--> statement-breakpoint
CREATE INDEX "bet_leg_ticket_idx" ON "bet_leg" USING btree ("ticket_id");--> statement-breakpoint
CREATE INDEX "bet_leg_event_idx" ON "bet_leg" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bet_ticket_user_request_uq" ON "bet_ticket" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "bet_ticket_user_created_idx" ON "bet_ticket" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "bet_ticket_status_idx" ON "bet_ticket" USING btree ("status");--> statement-breakpoint
CREATE INDEX "admin_audit_created_idx" ON "admin_audit" USING btree ("created_at");