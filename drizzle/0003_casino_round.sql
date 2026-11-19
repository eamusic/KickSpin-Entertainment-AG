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
ALTER TABLE "casino_round" ADD CONSTRAINT "casino_round_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "casino_round_provider_round_uq" ON "casino_round" USING btree ("provider","provider_round_id");--> statement-breakpoint
CREATE INDEX "casino_round_user_created_idx" ON "casino_round" USING btree ("user_id","created_at");