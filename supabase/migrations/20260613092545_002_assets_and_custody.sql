/*
# AssetFlow - Phase 2: hardware_assets, custody_ledger_entries, asset_documents

## New Tables
1. `hardware_assets` - Physical asset records with status/lifecycle tracking
2. `custody_ledger_entries` - Asset assignment/return tracking with digital signatures
3. `asset_documents` - Uploaded documents for assets
*/

CREATE TABLE IF NOT EXISTS hardware_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  blueprint_id uuid REFERENCES asset_blueprints(id) ON DELETE SET NULL,
  asset_name text NOT NULL,
  asset_code text UNIQUE NOT NULL,
  shortcode text UNIQUE NOT NULL,
  asset_type text NOT NULL,
  brand text,
  model text,
  serial_number text,
  purchase_date date,
  warranty_expiry_date date,
  status text NOT NULL DEFAULT 'onboarding' CHECK (status IN ('onboarding', 'available', 'assigned', 'maintenance', 'retired')),
  lifecycle_phase text NOT NULL DEFAULT 'available' CHECK (lifecycle_phase IN ('available', 'held', 'maintenance', 'retired')),
  current_custody_id uuid,
  qr_code_url text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE hardware_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "assets_select_tenant" ON hardware_assets;
CREATE POLICY "assets_select_tenant" ON hardware_assets FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = hardware_assets.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "assets_insert_admin" ON hardware_assets;
CREATE POLICY "assets_insert_admin" ON hardware_assets FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = hardware_assets.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "assets_update_admin" ON hardware_assets;
CREATE POLICY "assets_update_admin" ON hardware_assets FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = hardware_assets.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "assets_delete_admin" ON hardware_assets;
CREATE POLICY "assets_delete_admin" ON hardware_assets FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = hardware_assets.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS custody_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES hardware_assets(id) ON DELETE CASCADE,
  assigned_to uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_at timestamptz DEFAULT now(),
  expected_return_date date,
  returned_at timestamptz,
  returned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  signature_hash text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'returned', 'overdue')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE custody_ledger_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "custody_select_tenant" ON custody_ledger_entries;
CREATE POLICY "custody_select_tenant" ON custody_ledger_entries FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = custody_ledger_entries.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "custody_insert_admin" ON custody_ledger_entries;
CREATE POLICY "custody_insert_admin" ON custody_ledger_entries FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = custody_ledger_entries.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "custody_update_admin" ON custody_ledger_entries;
CREATE POLICY "custody_update_admin" ON custody_ledger_entries FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = custody_ledger_entries.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "custody_delete_admin" ON custody_ledger_entries;
CREATE POLICY "custody_delete_admin" ON custody_ledger_entries FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = custody_ledger_entries.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS asset_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES hardware_assets(id) ON DELETE CASCADE,
  doc_name text NOT NULL,
  doc_type text NOT NULL,
  file_url text NOT NULL,
  file_size bigint DEFAULT 0,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE asset_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "asset_docs_select_tenant" ON asset_documents;
CREATE POLICY "asset_docs_select_tenant" ON asset_documents FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_documents.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "asset_docs_insert_admin" ON asset_documents;
CREATE POLICY "asset_docs_insert_admin" ON asset_documents FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_documents.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "asset_docs_update_admin" ON asset_documents;
CREATE POLICY "asset_docs_update_admin" ON asset_documents FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_documents.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "asset_docs_delete_admin" ON asset_documents;
CREATE POLICY "asset_docs_delete_admin" ON asset_documents FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_documents.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE INDEX IF NOT EXISTS idx_hardware_assets_tenant ON hardware_assets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_hardware_assets_code ON hardware_assets(asset_code);
CREATE INDEX IF NOT EXISTS idx_hardware_assets_shortcode ON hardware_assets(shortcode);
CREATE INDEX IF NOT EXISTS idx_hardware_assets_status ON hardware_assets(status);
CREATE INDEX IF NOT EXISTS idx_custody_asset ON custody_ledger_entries(asset_id);
CREATE INDEX IF NOT EXISTS idx_custody_assigned_to ON custody_ledger_entries(assigned_to);
CREATE INDEX IF NOT EXISTS idx_custody_status ON custody_ledger_entries(status);
