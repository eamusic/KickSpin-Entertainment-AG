CREATE TABLE "player_limits" (
	"user_id" text PRIMARY KEY NOT NULL,
	"daily_stake_limit" bigint,
	"pending_daily_stake_limit" bigint,
	"pending_applies_at" timestamp with time zone,
	"excluded_until" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_limits_limite_positivo" CHECK ("player_limits"."daily_stake_limit" is null or "player_limits"."daily_stake_limit" > 0)
);
--> statement-breakpoint
ALTER TABLE "player_limits" ADD CONSTRAINT "player_limits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;