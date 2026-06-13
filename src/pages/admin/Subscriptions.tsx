import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useSubscriptions, useCreateSubscription, useUpdateSubscription } from '@/hooks/useSubscriptions';
import { useAssets } from '@/hooks/useAssets';
import { CreditCard, Plus } from 'lucide-react';
import { formatDate, formatCurrency, daysUntil, getStatusColor } from '@/lib/utils';

export default function Subscriptions() {
  const { data: subscriptions, isLoading } = useSubscriptions();
  const { data: assets } = useAssets();
  const createSub = useCreateSubscription();
  const updateSub = useUpdateSubscription();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ asset_id: '', service_name: '', renewal_date: '', amount: '', provider: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSub.mutateAsync({
      asset_id: form.asset_id, service_name: form.service_name, renewal_date: form.renewal_date,
      amount: form.amount ? parseFloat(form.amount) : null, provider: form.provider || null, status: 'active',
    });
    setShowAdd(false);
    setForm({ asset_id: '', service_name: '', renewal_date: '', amount: '', provider: '' });
  };

  return (
    <div>
      <Header title="Subscriptions" subtitle="Track linked subscriptions and renewals" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{(subscriptions ?? []).filter(s => { const d = daysUntil(s.renewal_date); return d !== null && d <= 30 && d > 0; }).length} renewals upcoming</p>
          <Button onClick={() => setShowAdd(true)}><Plus className="h-4 w-4 mr-2" /> Add Subscription</Button>
        </div>

        {isLoading ? (
          <p className="text-center text-gray-500 py-8">Loading...</p>
        ) : (subscriptions ?? []).length === 0 ? (
          <Card><CardContent className="p-8 text-center"><CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No subscriptions tracked</p></CardContent></Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Service</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Asset</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Provider</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Amount</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Renewal</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                      <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(subscriptions ?? []).map(sub => {
                      const d = daysUntil(sub.renewal_date);
                      return (
                        <tr key={sub.id} className="border-b border-gray-100 dark:border-gray-800">
                          <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{sub.service_name}</td>
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{(assets ?? []).find(a => a.id === sub.asset_id)?.asset_code || '—'}</td>
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{sub.provider || '—'}</td>
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{formatCurrency(sub.amount)}</td>
                          <td className="py-3 px-4">
                            <p className="text-gray-600 dark:text-gray-300">{formatDate(sub.renewal_date)}</p>
                            {d !== null && d > 0 && d <= 30 && <p className="text-xs text-amber-600">{d}d left</p>}
                            {d !== null && d <= 0 && <p className="text-xs text-red-600">Overdue</p>}
                          </td>
                          <td className="py-3 px-4"><Badge className={getStatusColor(sub.status)}>{sub.status}</Badge></td>
                          <td className="py-3 px-4 text-right">
                            {sub.status === 'active' && (
                              <Button variant="ghost" size="sm" onClick={() => updateSub.mutateAsync({ id: sub.id, status: 'expired' })}>Mark Expired</Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Subscription</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Asset *</Label>
              <Select value={form.asset_id} onValueChange={v => setForm(p => ({ ...p, asset_id: v }))} required>
                <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
                <SelectContent>
                  {(assets ?? []).map(a => <SelectItem key={a.id} value={a.id}>{a.asset_code} - {a.asset_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Service Name *</Label><Input value={form.service_name} onChange={e => setForm(p => ({ ...p, service_name: e.target.value }))} placeholder="Antivirus, Cloud License..." required /></div>
            <div className="space-y-2"><Label>Provider</Label><Input value={form.provider} onChange={e => setForm(p => ({ ...p, provider: e.target.value }))} placeholder="Vendor name" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Amount</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="0.00" /></div>
              <div className="space-y-2"><Label>Renewal Date *</Label><Input type="date" value={form.renewal_date} onChange={e => setForm(p => ({ ...p, renewal_date: e.target.value }))} required /></div>
            </div>
            <DialogFooter><Button type="submit" disabled={createSub.isPending}>{createSub.isPending ? 'Adding...' : 'Add Subscription'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
