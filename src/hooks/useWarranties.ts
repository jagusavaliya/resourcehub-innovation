import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import type { Warranty } from '@/types';

export function useWarranties() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useQuery({
    queryKey: ['warranties', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('warranties').select('*')
        .eq('tenant_id', tenantId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data as Warranty[]) ?? [];
    },
    enabled: !!tenantId,
  });
}

export function useCreateWarranty() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useMutation({
    mutationFn: async (input: Omit<Warranty, 'id' | 'created_at' | 'tenant_id'>) => {
      if (!tenantId) throw new Error('No tenant');
      const { data, error } = await supabase
        .from('warranties').insert({ ...input, tenant_id: tenantId }).select().single();
      if (error) throw error;
      return data as Warranty;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['warranties'] }); },
  });
}

export function useDeleteWarranty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('warranties').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['warranties'] }); },
  });
}
