import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAssignedAssets } from '@/hooks/useCustody';
import { useCustodyReturn } from '@/hooks/useCustody';
import { RotateCcw, Package } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import { useState } from 'react';

export default function ReturnAsset() {
  const { data: assigned, isLoading } = useAssignedAssets();
  const custodyReturn = useCustodyReturn();
  const [returning, setReturning] = useState<string | null>(null);

  const handleReturn = async (custodyId: string, assetId: string) => {
    setReturning(custodyId);
    try {
      await custodyReturn.mutateAsync({ custodyId, assetId });
    } catch (err) { console.error(err); }
    finally { setReturning(null); }
  };

  return (
    <div>
      <Header title="Return Asset" subtitle="Process asset returns from employees" />
      <div className="p-6">
        {isLoading ? (
          <p className="text-center text-gray-500 py-8">Loading...</p>
        ) : !assigned || assigned.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No assets currently assigned</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assigned.map(({ custody, asset }: any) => (
              <Card key={custody.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{asset?.asset_name}</p>
                      <p className="text-sm text-gray-500 font-mono">{asset?.asset_code}</p>
                    </div>
                    <Badge className={getStatusColor(asset?.status)}>{asset?.status}</Badge>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1 mb-4">
                    <p>Assigned: {formatDate(custody.assigned_at)}</p>
                    <p>Expected Return: {formatDate(custody.expected_return_date)}</p>
                  </div>
                  <Button className="w-full" size="sm" onClick={() => handleReturn(custody.id, asset.id)} disabled={returning === custody.id}>
                    <RotateCcw className="h-3 w-3 mr-1" />{returning === custody.id ? 'Processing...' : 'Process Return'}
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
