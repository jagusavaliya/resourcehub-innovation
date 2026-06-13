import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAssets } from '@/hooks/useAssets';
import { useMaintenanceRequests } from '@/hooks/useMaintenance';
import { useSubscriptions } from '@/hooks/useSubscriptions';
import { useWarranties } from '@/hooks/useWarranties';
import { Package, Wrench, CreditCard, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { formatDate, daysUntil } from '@/lib/utils';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export default function Reports() {
  const { data: assets } = useAssets();
  const { data: maintenance } = useMaintenanceRequests();
  const { data: subscriptions } = useSubscriptions();
  const { data: warranties } = useWarranties();

  const statusDist = [
    { name: 'Available', value: (assets ?? []).filter(a => a.status === 'available').length },
    { name: 'Assigned', value: (assets ?? []).filter(a => a.status === 'assigned').length },
    { name: 'Maintenance', value: (assets ?? []).filter(a => a.status === 'maintenance').length },
    { name: 'Retired', value: (assets ?? []).filter(a => a.status === 'retired').length },
  ].filter(d => d.value > 0);

  const typeMap = new Map<string, number>();
  (assets ?? []).forEach(a => typeMap.set(a.asset_type, (typeMap.get(a.asset_type) || 0) + 1));
  const typeDist = Array.from(typeMap.entries()).map(([name, value]) => ({ name, value }));

  const maintStats = [
    { name: 'Open', value: (maintenance ?? []).filter(m => m.status === 'open').length },
    { name: 'In Progress', value: (maintenance ?? []).filter(m => m.status === 'in_progress').length },
    { name: 'Resolved', value: (maintenance ?? []).filter(m => m.status === 'resolved').length },
  ];

  const expiring = (warranties ?? []).filter(w => { const d = daysUntil(w.warranty_end); return d !== null && d <= 90 && d >= 0; });

  const exportCSV = (data: any[], name: string) => {
    if (!data.length) return;
    const h = Object.keys(data[0]);
    const csv = [h.join(','), ...data.map(r => h.map(k => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${name}.csv`; a.click();
  };

  return (
    <div>
      <Header title="Reports" subtitle="Analytics and data exports" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card><CardContent className="p-4 text-center"><Package className="h-8 w-8 text-blue-600 mx-auto mb-2" /><p className="text-2xl font-bold text-gray-900 dark:text-white">{(assets ?? []).length}</p><p className="text-sm text-gray-500">Total Assets</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><Wrench className="h-8 w-8 text-amber-600 mx-auto mb-2" /><p className="text-2xl font-bold text-gray-900 dark:text-white">{(maintenance ?? []).filter(m => m.status !== 'resolved').length}</p><p className="text-sm text-gray-500">Active Maintenance</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><CreditCard className="h-8 w-8 text-emerald-600 mx-auto mb-2" /><p className="text-2xl font-bold text-gray-900 dark:text-white">{(subscriptions ?? []).filter(s => s.status === 'active').length}</p><p className="text-sm text-gray-500">Active Subscriptions</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><FileText className="h-8 w-8 text-red-600 mx-auto mb-2" /><p className="text-2xl font-bold text-gray-900 dark:text-white">{expiring.length}</p><p className="text-sm text-gray-500">Expiring Warranties</p></CardContent></Card>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => exportCSV(assets ?? [], 'assets')}>Export Assets CSV</Button>
          <Button variant="outline" size="sm" onClick={() => exportCSV(maintenance ?? [], 'maintenance')}>Export Maintenance CSV</Button>
          <Button variant="outline" size="sm" onClick={() => exportCSV(subscriptions ?? [], 'subscriptions')}>Export Subscriptions CSV</Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card><CardHeader><CardTitle>Asset Status Distribution</CardTitle></CardHeader>
            <CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusDist} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" paddingAngle={4} label>{statusDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Assets by Type</CardTitle></CardHeader>
            <CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={typeDist}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis /><Tooltip /><Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Maintenance Breakdown</CardTitle></CardHeader>
            <CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={maintStats}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Warranty Expiry Timeline</CardTitle></CardHeader>
            <CardContent>
              {expiring.length === 0 ? <p className="text-center text-gray-500 py-8">No warranties expiring in next 90 days</p> : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {expiring.map(w => { const d = daysUntil(w.warranty_end); return (
                    <div key={w.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                      <div><p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{w.doc_type.replace(/_/g, ' ')}</p><p className="text-xs text-gray-500">Expires: {formatDate(w.warranty_end)}</p></div>
                      <span className={`text-xs font-semibold ${d !== null && d <= 7 ? 'text-red-600' : 'text-amber-600'}`}>{d}d</span>
                    </div>
                  ); })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
