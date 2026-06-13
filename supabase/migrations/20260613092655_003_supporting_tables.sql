/*
# AssetFlow - Phase 3: warranties, maintenance_requests, subscriptions, notifications, audit_logs

## New Tables
1. `warranties` - Warranty and document records with expiry tracking
2. `maintenance_requests` - Maintenance ticket tracking with priorities
3. `subscriptions` - Linked subscription tracking with alert tiers
4. `notifications` - In-app notifications per user
5. `audit_logs` - Audit trail for all actions
*/

CREATE TABLE IF NOT EXISTS warranties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES hardware_assets(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('warranty_card', 'guarantee_certificate', 'purchase_invoice', 'vendor_doc')),
  file_url text NOT NULL,
  file_name text,
  warranty_start date,
  warranty_end date,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE warranties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "warranties_select_tenant" ON warranties;
CREATE POLICY "warranties_select_tenant" ON warranties FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = warranties.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "warranties_insert_admin" ON warranties;
CREATE POLICY "warranties_insert_admin" ON warranties FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = warranties.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "warranties_update_admin" ON warranties;
CREATE POLICY "warranties_update_admin" ON warranties FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = warranties.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "warranties_delete_admin" ON warranties;
CREATE POLICY "warranties_delete_admin" ON warranties FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = warranties.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES hardware_assets(id) ON DELETE CASCADE,
  issue_title text NOT NULL,
  issue_description text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE maintenance_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "maintenance_select_tenant" ON maintenance_requests;
CREATE POLICY "maintenance_select_tenant" ON maintenance_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = maintenance_requests.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "maintenance_insert_tenant" ON maintenance_requests;
CREATE POLICY "maintenance_insert_tenant" ON maintenance_requests FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = maintenance_requests.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "maintenance_update_admin" ON maintenance_requests;
CREATE POLICY "maintenance_update_admin" ON maintenance_requests FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = maintenance_requests.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "maintenance_delete_admin" ON maintenance_requests;
CREATE POLICY "maintenance_delete_admin" ON maintenance_requests FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = maintenance_requests.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES hardware_assets(id) ON DELETE CASCADE,
  service_name text NOT NULL,
  renewal_date date NOT NULL,
  amount numeric(10,2),
  provider text,
  alert_tier text NOT NULL DEFAULT 'none' CHECK (alert_tier IN ('none', '30_day', '7_day', 'expired')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subscriptions_select_tenant" ON subscriptions;
CREATE POLICY "subscriptions_select_tenant" ON subscriptions FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = subscriptions.tenant_id AND tenant_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "subscriptions_insert_admin" ON subscriptions;
CREATE POLICY "subscriptions_insert_admin" ON subscriptions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = subscriptions.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "subscriptions_update_admin" ON subscriptions;
CREATE POLICY "subscriptions_update_admin" ON subscriptions FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = subscriptions.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "subscriptions_delete_admin" ON subscriptions;
CREATE POLICY "subscriptions_delete_admin" ON subscriptions FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = subscriptions.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('asset_assigned', 'warranty_expiring', 'subscription_renewal', 'maintenance_update', 'return_overdue')),
  message text NOT NULL,
  read_status boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT
  TO authenticated USING (notifications.user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_tenant_admin" ON notifications;
CREATE POLICY "notifications_insert_tenant_admin" ON notifications FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = notifications.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE
  TO authenticated USING (notifications.user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
  TO authenticated USING (notifications.user_id = auth.uid());

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  details jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_select_tenant" ON audit_logs;
CREATE POLICY "audit_logs_select_tenant" ON audit_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = audit_logs.tenant_id AND tenant_members.user_id = auth.uid() AND tenant_members.role = 'admin')
  );

DROP POLICY IF EXISTS "audit_logs_insert_tenant" ON audit_logs;
CREATE POLICY "audit_logs_insert_tenant" ON audit_logs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenant_members WHERE tenant_members.tenant_id = audit_logs.tenant_id AND tenant_members.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_warranties_asset ON warranties(asset_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_asset ON maintenance_requests(asset_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_requests(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_asset ON subscriptions(asset_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_renewal ON subscriptions(renewal_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read_status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
