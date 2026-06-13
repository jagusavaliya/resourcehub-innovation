import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import type { DashboardStats } from '@/types';

export function useDashboardStats() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  return useQuery({
    queryKey: ['dashboard-stats', tenantId],
    queryFn: async (): Promise<DashboardStats> => {
      if (!tenantId) return {
        total_assets: 0, available_assets: 0, assigned_assets: 0,
        maintenance_assets: 0, retired_assets: 0, onboarding_assets: 0,
        open_maintenance: 0, in_progress_maintenance: 0,
        expiring_warranties: 0, active_subscriptions: 0, overdue_returns: 0, asset_utilization: 0,
      };

      const [assetsRes, maintRes, warrantRes, subsRes, custodyRes] = await Promise.all([
        supabase.from('hardware_assets').select('status').eq('tenant_id', tenantId),
        supabase.from('maintenance_requests').select('status').eq('tenant_id', tenantId),
        supabase.from('warranties').select('warranty_end').eq('tenant_id', tenantId),
        supabase.from('subscriptions').select('status').eq('tenant_id', tenantId),
        supabase.from('custody_ledger_entries').select('status').eq('tenant_id', tenantId),
      ]);

      const assets = assetsRes.data ?? [];
      const maint = maintRes.data ?? [];
      const warrants = warrantRes.data ?? [];
      const subs = subsRes.data ?? [];
      const custody = custodyRes.data ?? [];
      const thirtyD = new Date(); thirtyD.setDate(thirtyD.getDate() + 30);
      const total = assets.length;
      const assigned = assets.filter(a => a.status === 'assigned').length;

      return {
        total_assets: total,
        available_assets: assets.filter(a => a.status === 'available').length,
        assigned_assets: assigned,
        maintenance_assets: assets.filter(a => a.status === 'maintenance').length,
        retired_assets: assets.filter(a => a.status === 'retired').length,
        onboarding_assets: assets.filter(a => a.status === 'onboarding').length,
        open_maintenance: maint.filter(m => m.status === 'open').length,
        in_progress_maintenance: maint.filter(m => m.status === 'in_progress').length,
        expiring_warranties: warrants.filter(w => w.warranty_end && new Date(w.warranty_end) <= thirtyD && new Date(w.warranty_end) >= new Date()).length,
        active_subscriptions: subs.filter(s => s.status === 'active').length,
        overdue_returns: custody.filter(c => c.status === 'overdue').length,
        asset_utilization: total > 0 ? Math.round((assigned / total) * 100) : 0,
      };
    },
    enabled: !!tenantId,
    staleTime: 30000,
  });
}
