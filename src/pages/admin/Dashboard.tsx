import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDashboardStats } from '@/hooks/useDashboard';
import { useAssets } from '@/hooks/useAssets';
import { useMaintenanceRequests } from '@/hooks/useMaintenance';
import { useSubscriptions } from '@/hooks/useSubscriptions';
import { useWarranties } from '@/hooks/useWarranties';
import { Package, CheckCircle, UserCheck, Wrench, Archive, AlertTriangle, TrendingUp, DollarSign, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { formatDate, daysUntil, formatCurrency } from '@/lib/utils';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function StatCard({ title, value, icon: Icon, color, subtitle }: { title: string; value: number | string; icon: any; color: string; subtitle?: string }) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
            {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{subtitle}</p>}
          </div>
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data: stats } = useDashboardStats();
  const { data: assets } = useAssets();
  const { data: maintenance } = useMaintenanceRequests();
  const { data: subscriptions } = useSubscriptions();
  const { data: warranties } = useWarranties();

  const statusData = [
    { name: 'Available', value: stats?.available_assets ?? 0 },
    { name: 'Assigned', value: stats?.assigned_assets ?? 0 },
    { name: 'Maintenance', value: stats?.maintenance_assets ?? 0 },
    { name: 'Retired', value: stats?.retired_assets ?? 0 },
    { name: 'Onboarding', value: stats?.onboarding_assets ?? 0 },
  ].filter(d => d.value > 0);

  const typeMap = new Map<string, number>();
  (assets ?? []).forEach(a => typeMap.set(a.asset_type, (typeMap.get(a.asset_type) || 0) + 1));
  const typeData = Array.from(typeMap.entries()).map(([name, value]) => ({ name, value }));

  const maintStats = [
    { name: 'Open', value: stats?.open_maintenance ?? 0 },
    { name: 'In Progress', value: stats?.in_progress_maintenance ?? 0 },
    { name: 'Resolved', value: (maintenance ?? []).filter(m => m.status === 'resolved').length },
  ];

  const upcomingSubs = (subscriptions ?? []).filter(s => s.status === 'active')
    .sort((a, b) => new Date(a.renewal_date).getTime() - new Date(b.renewal_date).getTime()).slice(0, 5);

  const expiringWarranties = (warranties ?? []).filter(w => {
    const d = daysUntil(w.warranty_end);
    return d !== null && d <= 90 && d >= 0;
  }).slice(0, 5);

  const recentAssets = (assets ?? []).slice(0, 5);

  return (
    <div>
      <Header title="Dashboard" subtitle="Overview of your asset portfolio" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Assets" value={stats?.total_assets ?? 0} icon={Package} color="bg-blue-600" />
          <StatCard title="Available" value={stats?.available_assets ?? 0} icon={CheckCircle} color="bg-emerald-600" />
          <StatCard title="Assigned" value={stats?.assigned_assets ?? 0} icon={UserCheck} color="bg-amber-600" />
          <StatCard title="In Maintenance" value={stats?.maintenance_assets ?? 0} icon={Wrench} color="bg-orange-600" />
          <StatCard title="Retired" value={stats?.retired_assets ?? 0} icon={Archive} color="bg-slate-600" />
          <StatCard title="Open Maintenance" value={stats?.open_maintenance ?? 0} icon={AlertTriangle} color="bg-red-600" />
          <StatCard title="Active Subscriptions" value={stats?.active_subscriptions ?? 0} icon={DollarSign} color="bg-cyan-600" />
          <StatCard title="Utilization" value={`${stats?.asset_utilization ?? 0}%`} icon={TrendingUp} color="bg-indigo-600" subtitle="Assigned / Total" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Asset Distribution by Type</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Status Distribution</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label>
                      {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Maintenance Stats</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={maintStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Upcoming Subscription Renewals</CardTitle></CardHeader>
            <CardContent>
              {upcomingSubs.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No active subscriptions</p>
              ) : (
                <div className="space-y-3">
                  {upcomingSubs.map(sub => {
                    const days = daysUntil(sub.renewal_date) ?? 0;
                    return (
                      <div key={sub.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{sub.service_name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{sub.provider || 'Unknown provider'}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant={days <= 7 ? 'danger' : days <= 30 ? 'warning' : 'default'}>
                            {days > 0 ? `${days}d left` : 'Overdue'}
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1">{formatDate(sub.renewal_date)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Expiring Warranties</CardTitle></CardHeader>
            <CardContent>
              {expiringWarranties.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No warranties expiring soon</p>
              ) : (
                <div className="space-y-3">
                  {expiringWarranties.map(w => {
                    const d = daysUntil(w.warranty_end) ?? 0;
                    return (
                      <div key={w.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{w.doc_type.replace(/_/g, ' ')}</p>
                          <p className="text-xs text-gray-500">Expires: {formatDate(w.warranty_end)}</p>
                        </div>
                        <Badge variant={d <= 7 ? 'danger' : 'warning'}>{d}d</Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recently Added Assets</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Asset</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Code</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Type</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAssets.map(a => (
                      <tr key={a.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{a.asset_name}</td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-300 font-mono">{a.asset_code}</td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{a.asset_type}</td>
                        <td className="py-3 px-4"><Badge className={getStatusColorInline(a.status)}>{a.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function getStatusColorInline(status: string): string {
  const c: Record<string, string> = {
    onboarding: 'bg-sky-100 text-sky-800', available: 'bg-emerald-100 text-emerald-800',
    assigned: 'bg-amber-100 text-amber-800', maintenance: 'bg-orange-100 text-orange-800',
    retired: 'bg-slate-100 text-slate-700',
  };
  return c[status] || 'bg-slate-100 text-slate-700';
}
