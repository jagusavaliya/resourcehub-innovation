import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAssets } from '@/hooks/useAssets';
import { Plus, Search, QrCode, Eye } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function Assets() {
  const { data: assets, isLoading } = useAssets();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const filtered = (assets ?? []).filter(a => {
    const ms = !search || a.asset_name.toLowerCase().includes(search.toLowerCase()) ||
      a.asset_code.toLowerCase().includes(search.toLowerCase()) ||
      a.shortcode.toLowerCase().includes(search.toLowerCase()) ||
      a.serial_number?.toLowerCase().includes(search.toLowerCase());
    const mst = statusFilter === 'all' || a.status === statusFilter;
    return ms && mst;
  });

  return (
    <div>
      <Header title="Assets" subtitle="Manage your hardware asset inventory" />
      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="Search by name, code, serial..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100">
              <option value="all">All Status</option>
              <option value="onboarding">Onboarding</option>
              <option value="available">Available</option>
              <option value="assigned">Assigned</option>
              <option value="maintenance">Maintenance</option>
              <option value="retired">Retired</option>
            </select>
          </div>
          <Button onClick={() => navigate('/admin/assets/create')}><Plus className="h-4 w-4 mr-2" /> Create Asset</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Asset</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Shortcode</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Brand/Model</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Warranty</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={8} className="text-center py-8 text-gray-500">Loading...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-8 text-gray-500">No assets found</td></tr>
                  ) : filtered.map(a => (
                    <tr key={a.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-900 dark:text-white">{a.asset_name}</p>
                        {a.serial_number && <p className="text-xs text-gray-500">S/N: {a.serial_number}</p>}
                      </td>
                      <td className="py-3 px-4 font-mono text-sm text-gray-700 dark:text-gray-300">{a.asset_code}</td>
                      <td className="py-3 px-4 font-mono text-sm text-gray-700 dark:text-gray-300">{a.shortcode}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{a.asset_type}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{[a.brand, a.model].filter(Boolean).join(' ')}</td>
                      <td className="py-3 px-4"><Badge className={getStatusColor(a.status)}>{a.status}</Badge></td>
                      <td className="py-3 px-4 text-gray-500 dark:text-gray-400">{formatDate(a.warranty_expiry_date)}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setQrUrl(a.qr_code_url)}><QrCode className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/assets/${a.id}`)}><Eye className="h-4 w-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!qrUrl} onOpenChange={() => setQrUrl(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>QR Code</DialogTitle></DialogHeader>
          {qrUrl && <div className="flex justify-center p-4"><img src={qrUrl} alt="QR Code" className="w-64 h-64" /></div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
