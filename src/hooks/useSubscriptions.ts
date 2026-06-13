import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import type { Subscription } from '@/types';

export function useSubscriptions() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useQuery({
    queryKey: ['subscriptions', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('subscriptions').select('*')
        .eq('tenant_id', tenantId).order('renewal_date', { ascending: true });
      if (error) throw error;
      return (data as Subscription[]) ?? [];
    },
    enabled: !!tenantId,
  });
}

export function useCreateSubscription() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useMutation({
    mutationFn: async (input: Omit<Subscription, 'id' | 'created_at' | 'updated_at' | 'tenant_id' | 'alert_tier'>) => {
      if (!tenantId) throw new Error('No tenant');
      const { data, error } = await supabase
        .from('subscriptions').insert({ ...input, tenant_id: tenantId, alert_tier: 'none' }).select().single();
      if (error) throw error;
      return data as Subscription;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subscriptions'] }); },
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Subscription> & { id: string }) => {
      const { data, error } = await supabase
        .from('subscriptions').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data as Subscription;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subscriptions'] }); },
  });
}
