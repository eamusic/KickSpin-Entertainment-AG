CREATE OR REPLACE FUNCTION ledger_entry_inmutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entry es solo de lectura: no se permite %', TG_OP;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER ledger_entry_no_update_delete
BEFORE UPDATE OR DELETE ON ledger_entry
FOR EACH ROW EXECUTE FUNCTION ledger_entry_inmutable();
--> statement-breakpoint
CREATE TRIGGER ledger_entry_no_truncate
BEFORE TRUNCATE ON ledger_entry
FOR EACH STATEMENT EXECUTE FUNCTION ledger_entry_inmutable();
