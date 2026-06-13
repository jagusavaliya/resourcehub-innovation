/*
# AssetFlow - Phase 1: Core Tables (tenants, tenant_members, asset_blueprints)

## Overview
Create the foundational tables first since other tables and RLS policies depend on them.

## New Tables
1. `tenants` - Organization/tenant records
2. `tenant_members` - Maps users to tenants with roles (admin/employee)
3. `asset_blueprints` - Asset templates per tenant

## Security
- RLS enabled on all tables
- tenant_members-based membership checks for access control
*/

CREATE TABLE IF NOT EXISTS tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS tenant_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'employee')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, tenant_id)
);

ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

-- Now add RLS policies (tenant_members exists, so we can reference it)

DROP POLICY IF EXISTS "tenant_select_member" ON tenants;
CREATE POLICY "tenant_select_member" ON tenants FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = tenants.id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "tenant_insert_admin" ON tenants;
CREATE POLICY "tenant_insert_admin" ON tenants FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "tenant_update_admin" ON tenants;
CREATE POLICY "tenant_update_admin" ON tenants FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = tenants.id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "tenant_delete_admin" ON tenants;
CREATE POLICY "tenant_delete_admin" ON tenants FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = tenants.id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "tenant_members_select_own_tenant" ON tenant_members;
CREATE POLICY "tenant_members_select_own_tenant" ON tenant_members FOR SELECT
  TO authenticated USING (
    tenant_members.tenant_id IN (SELECT tenant_id FROM tenant_members tm WHERE tm.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "tenant_members_insert_admin" ON tenant_members;
CREATE POLICY "tenant_members_insert_admin" ON tenant_members FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members tm WHERE tm.tenant_id = tenant_members.tenant_id AND tm.user_id = auth.uid() AND tm.role = 'admin')
  );

DROP POLICY IF EXISTS "tenant_members_update_admin" ON tenant_members;
CREATE POLICY "tenant_members_update_admin" ON tenant_members FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members tm WHERE tm.tenant_id = tenant_members.tenant_id AND tm.user_id = auth.uid() AND tm.role = 'admin')
  );

DROP POLICY IF EXISTS "tenant_members_delete_admin" ON tenant_members;
CREATE POLICY "tenant_members_delete_admin" ON tenant_members FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members tm WHERE tm.tenant_id = tenant_members.tenant_id AND tm.user_id = auth.uid() AND tm.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS asset_blueprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  asset_type text NOT NULL,
  brand text,
  model text,
  specifications jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE asset_blueprints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "blueprints_select_tenant" ON asset_blueprints;
CREATE POLICY "blueprints_select_tenant" ON asset_blueprints FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_blueprints.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "blueprints_insert_admin" ON asset_blueprints;
CREATE POLICY "blueprints_insert_admin" ON asset_blueprints FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_blueprints.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "blueprints_update_admin" ON asset_blueprints;
CREATE POLICY "blueprints_update_admin" ON asset_blueprints FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_blueprints.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "blueprints_delete_admin" ON asset_blueprints;
CREATE POLICY "blueprints_delete_admin" ON asset_blueprints FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = asset_blueprints.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE INDEX IF NOT EXISTS idx_tenant_members_user ON tenant_members(user_id);
CREATE INDEX IF NOT EXISTS idx_tenant_members_tenant ON tenant_members(tenant_id);
