export type UserRole = 'admin' | 'employee';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface TenantMember {
  id: string;
  user_id: string;
  tenant_id: string;
  role: UserRole;
  created_at: string;
}

export interface AssetBlueprint {
  id: string;
  tenant_id: string;
  name: string;
  asset_type: string;
  brand: string | null;
  model: string | null;
  specifications: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type AssetStatus = 'onboarding' | 'available' | 'assigned' | 'maintenance' | 'retired';
export type LifecyclePhase = 'available' | 'held' | 'maintenance' | 'retired';

export interface HardwareAsset {
  id: string;
  tenant_id: string;
  blueprint_id: string | null;
  asset_name: string;
  asset_code: string;
  shortcode: string;
  asset_type: string;
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  purchase_date: string | null;
  warranty_expiry_date: string | null;
  status: AssetStatus;
  lifecycle_phase: LifecyclePhase;
  current_custody_id: string | null;
  qr_code_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type CustodyStatus = 'active' | 'returned' | 'overdue';

export interface CustodyLedgerEntry {
  id: string;
  tenant_id: string;
  asset_id: string;
  assigned_to: string;
  assigned_by: string;
  assigned_at: string;
  expected_return_date: string | null;
  returned_at: string | null;
  returned_by: string | null;
  signature_hash: string;
  status: CustodyStatus;
  created_at: string;
  asset?: HardwareAsset;
}

export type WarrantyDocType = 'warranty_card' | 'guarantee_certificate' | 'purchase_invoice' | 'vendor_doc';

export interface Warranty {
  id: string;
  tenant_id: string;
  asset_id: string;
  doc_type: WarrantyDocType;
  file_url: string;
  file_name: string | null;
  warranty_start: string | null;
  warranty_end: string | null;
  notes: string | null;
  created_at: string;
  asset?: HardwareAsset;
}

export type MaintenancePriority = 'low' | 'medium' | 'high' | 'critical';
export type MaintenanceStatus = 'open' | 'in_progress' | 'resolved';

export interface MaintenanceRequest {
  id: string;
  tenant_id: string;
  asset_id: string;
  issue_title: string;
  issue_description: string | null;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  requested_by: string;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  asset?: HardwareAsset;
}

export type SubscriptionAlertTier = 'none' | '30_day' | '7_day' | 'expired';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export interface Subscription {
  id: string;
  tenant_id: string;
  asset_id: string;
  service_name: string;
  renewal_date: string;
  amount: number | null;
  provider: string | null;
  alert_tier: SubscriptionAlertTier;
  status: SubscriptionStatus;
  created_at: string;
  updated_at: string;
  asset?: HardwareAsset;
}

export type NotificationType = 'asset_assigned' | 'warranty_expiring' | 'subscription_renewal' | 'maintenance_update' | 'return_overdue';

export interface Notification {
  id: string;
  tenant_id: string;
  user_id: string;
  type: NotificationType;
  message: string;
  read_status: boolean;
  created_at: string;
}

export interface AssetDocument {
  id: string;
  tenant_id: string;
  asset_id: string;
  doc_name: string;
  doc_type: string;
  file_url: string;
  file_size: number;
  uploaded_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  tenant_id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  tenant_id: string;
  tenant_name: string;
}

export interface DashboardStats {
  total_assets: number;
  available_assets: number;
  assigned_assets: number;
  maintenance_assets: number;
  retired_assets: number;
  onboarding_assets: number;
  open_maintenance: number;
  in_progress_maintenance: number;
  expiring_warranties: number;
  active_subscriptions: number;
  overdue_returns: number;
  asset_utilization: number;
}
