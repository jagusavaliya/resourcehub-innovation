import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import type { CustodyLedgerEntry, HardwareAsset } from '@/types';
import { hashSignature, generateIdempotencyKey } from '@/lib/utils';

export function useCustodyHistory(assetId: string | undefined) {
  return useQuery({
    queryKey: ['custody', assetId],
    queryFn: async () => {
      if (!assetId) return [];
      const { data, error } = await supabase
        .from('custody_ledger_entries').select('*')
        .eq('asset_id', assetId).order('assigned_at', { ascending: false });
      if (error) throw error;
      return (data as CustodyLedgerEntry[]) ?? [];
    },
    enabled: !!assetId,
  });
}

export function useCustodyCheckout() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async ({ assetId, assignedTo, expectedReturnDate }: { assetId: string; assignedTo: string; expectedReturnDate?: string }) => {
      if (!tenantId || !userId) throw new Error('Not authenticated');
      const idempotencyKey = generateIdempotencyKey();
      const sigHash = await hashSignature(`${assetId}-${assignedTo}-${userId}-${Date.now()}-${idempotencyKey}`);

      const { data, error } = await supabase
        .from('custody_ledger_entries')
        .insert({
          tenant_id: tenantId, asset_id: assetId, assigned_to: assignedTo,
          assigned_by: userId, expected_return_date: expectedReturnDate || null,
          signature_hash: sigHash, status: 'active',
        }).select().single();
      if (error) throw error;

      await supabase.from('hardware_assets').update({
        status: 'assigned', lifecycle_phase: 'held', current_custody_id: data.id,
      }).eq('id', assetId);

      await supabase.from('notifications').insert({
        tenant_id: tenantId, user_id: assignedTo, type: 'asset_assigned',
        message: `An asset has been assigned to you. Return by ${expectedReturnDate || 'N/A'}.`,
      });

      await supabase.from('audit_logs').insert({
        tenant_id: tenantId, user_id: userId, action: 'custody_checkout',
        entity_type: 'hardware_asset', entity_id: assetId,
        details: { assigned_to: assignedTo, custody_id: data.id, idempotency_key: idempotencyKey },
      });

      return data as CustodyLedgerEntry;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assets'] });
      qc.invalidateQueries({ queryKey: ['custody'] });
    },
  });
}

export function useCustodyReturn() {
  const qc = useQueryClient();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);
  const userId = useAuthStore(s => s.profile?.id);

  return useMutation({
    mutationFn: async ({ custodyId, assetId }: { custodyId: string; assetId: string }) => {
      if (!tenantId || !userId) throw new Error('Not authenticated');

      const { data: custody, error: custErr } = await supabase
        .from('custody_ledger_entries').select('*')
        .eq('id', custodyId).eq('status', 'active').maybeSingle();
      if (custErr) throw custErr;
      if (!custody) throw new Error('No active custody record found');

      const { error: updErr } = await supabase
        .from('custody_ledger_entries').update({
          returned_at: new Date().toISOString(), returned_by: userId, status: 'returned',
        }).eq('id', custodyId);
      if (updErr) throw updErr;

      const { error: assetErr } = await supabase
        .from('hardware_assets').update({
          status: 'available', lifecycle_phase: 'available', current_custody_id: null,
        }).eq('id', assetId);
      if (assetErr) throw assetErr;

      await supabase.from('audit_logs').insert({
        tenant_id: tenantId, user_id: userId, action: 'custody_return',
        entity_type: 'hardware_asset', entity_id: assetId, details: { custody_id: custodyId },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assets'] });
      qc.invalidateQueries({ queryKey: ['custody'] });
    },
  });
}

export function useMyAssets() {
  const userId = useAuthStore(s => s.profile?.id);
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  return useQuery({
    queryKey: ['my-assets', userId],
    queryFn: async () => {
      if (!userId || !tenantId) return [];
      const { data, error } = await supabase
        .from('custody_ledger_entries').select('*, hardware_assets(*)')
        .eq('assigned_to', userId).eq('status', 'active')
        .order('assigned_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId && !!tenantId,
  });
}

export function useAssignedAssets() {
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  return useQuery({
    queryKey: ['assigned-assets', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data: custody, error: cErr } = await supabase
        .from('custody_ledger_entries').select('*')
        .eq('tenant_id', tenantId).eq('status', 'active');
      if (cErr) throw cErr;
      if (!custody || custody.length === 0) return [];

      const assetIds = custody.map((c: any) => c.asset_id);
      const { data: assets, error: aErr } = await supabase
        .from('hardware_assets').select('*').in('id', assetIds);
      if (aErr) throw aErr;

      return (custody as CustodyLedgerEntry[]).map(c => ({
        custody: c,
        asset: (assets as HardwareAsset[])?.find(a => a.id === c.asset_id),
      })).filter(item => item.asset);
    },
    enabled: !!tenantId,
  });
}
