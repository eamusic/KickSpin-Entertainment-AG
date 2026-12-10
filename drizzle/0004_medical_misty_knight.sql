CREATE TABLE "fx_rate" (
	"currency" text PRIMARY KEY NOT NULL,
	"per_eur_ppm" bigint NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fx_rate_moneda_valida" CHECK ("fx_rate"."currency" in ('CHF','USD')),
	CONSTRAINT "fx_rate_positiva" CHECK ("fx_rate"."per_eur_ppm" > 0)
);
