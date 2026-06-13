import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useCreateAsset } from '@/hooks/useAssets';
import { Save } from 'lucide-react';

export default function CreateAsset() {
  const navigate = useNavigate();
  const createAsset = useCreateAsset();
  const [form, setForm] = useState({
    asset_name: '', asset_type: '', brand: '', model: '',
    serial_number: '', purchase_date: '', warranty_expiry_date: '',
    status: 'onboarding', notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAsset.mutateAsync({
        asset_name: form.asset_name,
        asset_type: form.asset_type,
        brand: form.brand || null,
        model: form.model || null,
        serial_number: form.serial_number || null,
        purchase_date: form.purchase_date || null,
        warranty_expiry_date: form.warranty_expiry_date || null,
        status: form.status as any,
        lifecycle_phase: form.status === 'assigned' ? 'held' : 'available',
        blueprint_id: null,
        notes: form.notes || null,
      });
      navigate('/admin/assets');
    } catch (err) { console.error(err); }
  };

  const up = (f: string, v: string) => setForm(p => ({ ...p, [f]: v }));

  return (
    <div>
      <Header title="Create Asset" subtitle="Add a new hardware asset to your inventory" />
      <div className="p-6 max-w-3xl">
        <form onSubmit={handleSubmit}>
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="asset_name">Asset Name *</Label>
                  <Input id="asset_name" value={form.asset_name} onChange={e => up('asset_name', e.target.value)} required placeholder="Dell Latitude 5540" />
                </div>
                <div className="space-y-2">
                  <Label>Asset Type *</Label>
                  <Select value={form.asset_type} onValueChange={v => up('asset_type', v)}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      {['Laptop', 'Desktop', 'Monitor', 'Printer', 'Phone', 'Tablet', 'Server', 'Network', 'Other'].map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => up('status', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['onboarding', 'available', 'assigned', 'maintenance', 'retired'].map(s => (
                        <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Brand</Label><Input value={form.brand} onChange={e => up('brand', e.target.value)} placeholder="Dell, HP, Apple..." /></div>
                <div className="space-y-2"><Label>Model</Label><Input value={form.model} onChange={e => up('model', e.target.value)} placeholder="Latitude 5540" /></div>
                <div className="space-y-2"><Label>Serial Number</Label><Input value={form.serial_number} onChange={e => up('serial_number', e.target.value)} placeholder="SN-123456789" /></div>
                <div className="space-y-2"><Label>Purchase Date</Label><Input type="date" value={form.purchase_date} onChange={e => up('purchase_date', e.target.value)} /></div>
                <div className="space-y-2"><Label>Warranty Expiry Date</Label><Input type="date" value={form.warranty_expiry_date} onChange={e => up('warranty_expiry_date', e.target.value)} /></div>
                <div className="space-y-2 sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => up('notes', e.target.value)} placeholder="Additional notes..." rows={3} /></div>
              </div>
              <div className="flex items-center gap-3 pt-4">
                <Button type="submit" disabled={createAsset.isPending}>
                  <Save className="h-4 w-4 mr-2" />{createAsset.isPending ? 'Creating...' : 'Create Asset'}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate('/admin/assets')}>Cancel</Button>
                {createAsset.isError && <p className="text-sm text-red-600 dark:text-red-400">Failed to create asset.</p>}
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
