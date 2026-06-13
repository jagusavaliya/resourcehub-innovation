import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMyAssets } from '@/hooks/useCustody';
import { Package, RotateCcw } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

export default function MyAssets() {
  const { data: myAssets, isLoading } = useMyAssets();
  const navigate = useNavigate();

  return (
    <div>
      <Header title="My Assets" subtitle="Assets currently assigned to you" />
      <div className="p-6">
        {isLoading ? <p className="text-center text-gray-500 py-8">Loading...</p> : !myAssets || myAssets.length === 0 ? (
          <Card><CardContent className="p-8 text-center"><Package className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500 dark:text-gray-400">No assets assigned to you</p></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myAssets.map((entry: any) => {
              const asset = entry.hardware_assets;
              if (!asset) return null;
              return (
                <Card key={entry.id}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{asset.asset_name}</p>
                        <p className="text-sm text-gray-500 font-mono">{asset.asset_code}</p>
                      </div>
                      <Badge className={getStatusColor(asset.status)}>{asset.status}</Badge>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1 mb-4">
                      <p>Type: {asset.asset_type}</p>
                      <p>Brand: {asset.brand || '—'}</p>
                      <p>Model: {asset.model || '—'}</p>
                      <p>Assigned: {formatDate(entry.assigned_at)}</p>
                      {entry.expected_return_date && <p>Expected Return: {formatDate(entry.expected_return_date)}</p>}
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => navigate('/employee/return')}>
                      <RotateCcw className="h-3 w-3 mr-1" /> Return Asset
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
