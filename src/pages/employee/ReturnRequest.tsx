import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCustodyReturn } from '@/hooks/useCustody';
import { useAuthStore } from '@/stores/auth';
import { supabase } from '@/lib/supabase';
import { RotateCcw, Package } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import type { HardwareAsset, CustodyLedgerEntry } from '@/types';

interface AssetWithCustody extends HardwareAsset { custody: CustodyLedgerEntry; }

export default function ReturnRequest() {
  const [assigned, setAssigned] = useState<AssetWithCustody[]>([]);
  const [loading, setLoading] = useState(true);
  const [returning, setReturning] = useState<string | null>(null);
  const custodyReturn = useCustodyReturn();
  const userId = useAuthStore(s => s.profile?.id);
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  useEffect(() => {
    if (!userId || !tenantId) return;
    (async () => {
      const { data: custody } = await supabase
        .from('custody_ledger_entries').select('*')
        .eq('tenant_id', tenantId!).eq('assigned_to', userId!).eq('status', 'active');
      if (custody && custody.length > 0) {
        const ids = custody.map((c: any) => c.asset_id);
        const { data: assets } = await supabase.from('hardware_assets').select('*').in('id', ids);
        const combined: AssetWithCustody[] = [];
        for (const c of custody) {
          const asset = (assets as HardwareAsset[])?.find(a => a.id === c.asset_id);
          if (asset) combined.push({ ...asset, custody: c as CustodyLedgerEntry });
        }
        setAssigned(combined);
      }
      setLoading(false);
    })();
  }, [userId, tenantId]);

  const handleReturn = async (custodyId: string, assetId: string) => {
    setReturning(custodyId);
    try {
      await custodyReturn.mutateAsync({ custodyId, assetId });
      setAssigned(prev => prev.filter(a => a.custody.id !== custodyId));
    } catch (err) { console.error(err); }
    finally { setReturning(null); }
  };

  return (
    <div>
      <Header title="Return Asset" subtitle="Return assets assigned to you" />
      <div className="p-6">
        {loading ? <p className="text-center text-gray-500 py-8">Loading...</p> : assigned.length === 0 ? (
          <Card><CardContent className="p-8 text-center"><Package className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No assets to return</p></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assigned.map(asset => (
              <Card key={asset.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div><p className="font-medium text-gray-900 dark:text-white">{asset.asset_name}</p><p className="text-sm text-gray-500 font-mono">{asset.asset_code}</p></div>
                    <Badge className={getStatusColor(asset.status)}>{asset.status}</Badge>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1 mb-4">
                    <p>Assigned: {formatDate(asset.custody.assigned_at)}</p>
                    <p>Expected Return: {formatDate(asset.custody.expected_return_date)}</p>
                  </div>
                  <Button className="w-full" size="sm" onClick={() => handleReturn(asset.custody.id, asset.id)} disabled={returning === asset.custody.id}>
                    <RotateCcw className="h-3 w-3 mr-1" />{returning === asset.custody.id ? 'Processing...' : 'Request Return'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
