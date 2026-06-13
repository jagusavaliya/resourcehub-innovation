import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { HardwareAsset } from '@/types';
import { useAuthStore } from '@/stores/auth';
import QRCode from 'qrcode';

export function useAssets() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  return useQuery({
    queryKey: ['assets', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('hardware_assets').select('*')
        .eq('tenant_id', tenantId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data as HardwareAsset[]) ?? [];
    },
    enabled: !!tenantId,
  });
}

export function useAsset(id: string | undefined) {
  return useQuery({
    queryKey: ['asset', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('hardware_assets').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data as HardwareAsset;
    },
    enabled: !!id,
  });
}

export function useCreateAsset() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async (input: Omit<HardwareAsset, 'id' | 'created_at' | 'updated_at' | 'tenant_id' | 'asset_code' | 'shortcode' | 'qr_code_url' | 'current_custody_id'>) => {
      if (!tenantId) throw new Error('No tenant');
      const { data: code, error: codeErr } = await supabase.rpc('generate_asset_code', { p_tenant_id: tenantId });
      if (codeErr) throw codeErr;
      const { data: sc, error: scErr } = await supabase.rpc('generate_shortcode');
      if (scErr) throw scErr;
      const qrDataUrl = await QRCode.toDataURL(code, { width: 256, margin: 2 });

      const { data, error } = await supabase
        .from('hardware_assets')
        .insert({ ...input, tenant_id: tenantId, asset_code: code, shortcode: sc, qr_code_url: qrDataUrl })
        .select().single();
      if (error) throw error;

      if (userId) {
        await supabase.from('audit_logs').insert({
          tenant_id: tenantId, user_id: userId, action: 'create_asset',
          entity_type: 'hardware_asset', entity_id: data.id,
          details: { asset_name: input.asset_name, asset_code: code },
        });
      }
      return data as HardwareAsset;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assets'] }); },
  });
}

export function useUpdateAsset() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<HardwareAsset> & { id: string }) => {
      const { data, error } = await supabase
        .from('hardware_assets').update(updates).eq('id', id).select().single();
      if (error) throw error;
      if (tenantId && userId) {
        await supabase.from('audit_logs').insert({
          tenant_id: tenantId, user_id: userId, action: 'update_asset',
          entity_type: 'hardware_asset', entity_id: id, details: updates as Record<string, unknown>,
        });
      }
      return data as HardwareAsset;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['assets'] });
      qc.invalidateQueries({ queryKey: ['asset', v.id] });
    },
  });
}

export function useDeleteAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hardware_assets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assets'] }); },
  });
}

export function useLookupAsset() {
  return useMutation({
    mutationFn: async (query: string) => {
      const { data, error } = await supabase
        .from('hardware_assets').select('*')
        .or(`asset_code.eq.${query},shortcode.eq.${query},serial_number.eq.${query}`)
        .maybeSingle();
      if (error) throw error;
      return data as HardwareAsset | null;
    },
  });
}
