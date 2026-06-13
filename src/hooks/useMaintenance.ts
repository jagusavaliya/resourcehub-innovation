import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import type { MaintenanceRequest } from '@/types';

export function useMaintenanceRequests() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useQuery({
    queryKey: ['maintenance', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('maintenance_requests').select('*')
        .eq('tenant_id', tenantId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data as MaintenanceRequest[]) ?? [];
    },
    enabled: !!tenantId,
  });
}

export function useCreateMaintenanceRequest() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async (input: { asset_id: string; issue_title: string; issue_description?: string; priority?: string }) => {
      if (!tenantId || !userId) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('maintenance_requests')
        .insert({ ...input, tenant_id: tenantId, requested_by: userId, priority: input.priority || 'medium' })
        .select().single();
      if (error) throw error;

      await supabase.from('hardware_assets')
        .update({ status: 'maintenance', lifecycle_phase: 'maintenance' })
        .eq('id', input.asset_id);

      return data as MaintenanceRequest;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
    },
  });
}

export function useUpdateMaintenanceRequest() {
  const qc = useQueryClient();
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MaintenanceRequest> & { id: string }) => {
      const resolvedUpdates = updates.status === 'resolved'
        ? { ...updates, resolved_by: userId, resolved_at: new Date().toISOString() }
        : updates;

      const { data, error } = await supabase
        .from('maintenance_requests').update(resolvedUpdates).eq('id', id).select().single();
      if (error) throw error;

      if (updates.status === 'resolved' && data.asset_id) {
        const { data: custody } = await supabase
          .from('custody_ledger_entries').select('id')
          .eq('asset_id', data.asset_id).eq('status', 'active').maybeSingle();
        if (custody) {
          await supabase.from('hardware_assets').update({ status: 'assigned' }).eq('id', data.asset_id);
        } else {
          await supabase.from('hardware_assets').update({ status: 'available', lifecycle_phase: 'available' }).eq('id', data.asset_id);
        }
      }

      return data as MaintenanceRequest;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
    },
  });
}
