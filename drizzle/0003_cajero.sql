CREATE TABLE "cash_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"request_id" text NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint NOT NULL,
	"method" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_note" text,
	"resolved_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "cash_request_kind_valido" CHECK ("cash_request"."kind" in ('deposit','withdrawal')),
	CONSTRAINT "cash_request_status_valido" CHECK ("cash_request"."status" in ('pending','approved','rejected','cancelled')),
	CONSTRAINT "cash_request_monto_positivo" CHECK ("cash_request"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "cash_request" ADD CONSTRAINT "cash_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cash_request_user_request_uq" ON "cash_request" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "cash_request_status_idx" ON "cash_request" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "cash_request_user_idx" ON "cash_request" USING btree ("user_id","created_at");