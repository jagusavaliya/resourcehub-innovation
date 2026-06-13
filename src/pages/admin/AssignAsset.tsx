import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useAssets } from '@/hooks/useAssets';
import { useCustodyCheckout } from '@/hooks/useCustody';
import { useAuthStore } from '@/stores/auth';
import { supabase } from '@/lib/supabase';
import { ClipboardList, CheckCircle } from 'lucide-react';

export default function AssignAsset() {
  const [assetId, setAssetId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [employees, setEmployees] = useState<{ id: string; email: string; full_name: string | null }[]>([]);
  const [success, setSuccess] = useState(false);
  const { data: assets } = useAssets();
  const checkout = useCustodyCheckout();
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  const availableAssets = (assets ?? []).filter(a => a.status === 'available');

  useEffect(() => {
    if (!tenantId) return;
    (async () => {
      const { data: members } = await supabase.from('tenant_members').select('user_id').eq('tenant_id', tenantId!);
      if (!members || members.length === 0) return;
      const ids = members.map((m: any) => m.user_id);
      const { data: { users } } = await supabase.auth.admin.listUsers();
      if (users) {
        setEmployees(users.filter(u => ids.includes(u.id)).map(u => ({
          id: u.id, email: u.email ?? '', full_name: u.user_metadata?.full_name ?? null,
        })));
      }
    })();
  }, [tenantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await checkout.mutateAsync({ assetId, assignedTo, expectedReturnDate });
      setSuccess(true);
      setAssetId(''); setAssignedTo(''); setExpectedReturnDate('');
    } catch (err) { console.error(err); }
  };

  if (success) {
    return (
      <div>
        <Header title="Assign Asset" subtitle="Custody checkout" />
        <div className="p-6 flex justify-center">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center">
              <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Asset Assigned Successfully</h2>
              <p className="text-gray-500 dark:text-gray-400 mb-4">The employee has been notified.</p>
              <Button onClick={() => setSuccess(false)}>Assign Another</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Assign Asset" subtitle="Check out an asset to an employee" />
      <div className="p-6 max-w-2xl">
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Select Asset *</Label>
                <Select value={assetId} onValueChange={setAssetId} required>
                  <SelectTrigger><SelectValue placeholder="Choose an available asset" /></SelectTrigger>
                  <SelectContent>
                    {availableAssets.map(a => <SelectItem key={a.id} value={a.id}>{a.asset_code} - {a.asset_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assign To *</Label>
                <Select value={assignedTo} onValueChange={setAssignedTo} required>
                  <SelectTrigger><SelectValue placeholder="Choose an employee" /></SelectTrigger>
                  <SelectContent>
                    {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.full_name || e.email}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Expected Return Date</Label><Input type="date" value={expectedReturnDate} onChange={e => setExpectedReturnDate(e.target.value)} /></div>
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={checkout.isPending}>
                  <ClipboardList className="h-4 w-4 mr-2" />{checkout.isPending ? 'Assigning...' : 'Assign Asset'}
                </Button>
                {checkout.isError && <p className="text-sm text-red-600">Failed to assign asset</p>}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
