/*
# AssetFlow - Phase 4: Helper functions and triggers

## Changes
1. `generate_asset_code()` - Auto-generates HW-XXXX codes per tenant
2. `generate_shortcode()` - Generates 10-char alphanumeric shortcodes
3. `update_updated_at()` - Auto-updates updated_at timestamp
4. Triggers on tenants, hardware_assets, maintenance_requests, subscriptions, asset_blueprints
*/

CREATE OR REPLACE FUNCTION generate_asset_code(p_tenant_id uuid)
RETURNS text AS $$
DECLARE
  next_seq int;
  code text;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(asset_code FROM 4) AS int)), 0) + 1
  INTO next_seq
  FROM hardware_assets
  WHERE tenant_id = p_tenant_id AND asset_code ~ '^HW-\d+$';
  code := 'HW-' || LPAD(next_seq::text, 4, '0');
  RETURN code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION generate_shortcode()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  result text := '';
  i int;
BEGIN
  FOR i IN 1..10 LOOP
    result := result || SUBSTRING(chars FROM (floor(random() * LENGTH(chars))::int + 1) FOR 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'tenants_updated_at') THEN
    CREATE TRIGGER tenants_updated_at BEFORE UPDATE ON tenants FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'hardware_assets_updated_at') THEN
    CREATE TRIGGER hardware_assets_updated_at BEFORE UPDATE ON hardware_assets FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'maintenance_requests_updated_at') THEN
    CREATE TRIGGER maintenance_requests_updated_at BEFORE UPDATE ON maintenance_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'subscriptions_updated_at') THEN
    CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'asset_blueprints_updated_at') THEN
    CREATE TRIGGER asset_blueprints_updated_at BEFORE UPDATE ON asset_blueprints FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
END $$;
