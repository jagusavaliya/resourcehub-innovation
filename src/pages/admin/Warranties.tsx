import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useWarranties, useCreateWarranty } from '@/hooks/useWarranties';
import { useAssets } from '@/hooks/useAssets';
import { FileText, Plus, Download } from 'lucide-react';
import { formatDate, daysUntil } from '@/lib/utils';
import type { WarrantyDocType } from '@/types';

export default function Warranties() {
  const { data: warranties, isLoading } = useWarranties();
  const { data: assets } = useAssets();
  const createWarranty = useCreateWarranty();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ asset_id: '', doc_type: 'warranty_card' as WarrantyDocType, file_url: '', file_name: '', warranty_start: '', warranty_end: '', notes: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createWarranty.mutateAsync({
      asset_id: form.asset_id, doc_type: form.doc_type, file_url: form.file_url,
      file_name: form.file_name || null, warranty_start: form.warranty_start || null,
      warranty_end: form.warranty_end || null, notes: form.notes || null,
    });
    setShowAdd(false);
    setForm({ asset_id: '', doc_type: 'warranty_card', file_url: '', file_name: '', warranty_start: '', warranty_end: '', notes: '' });
  };

  return (
    <div>
      <Header title="Warranties & Documents" subtitle="Track warranty expiry and manage asset documents" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{(warranties ?? []).filter(w => { const d = daysUntil(w.warranty_end); return d !== null && d <= 30 && d >= 0; }).length} warranties expiring soon</p>
          <Button onClick={() => setShowAdd(true)}><Plus className="h-4 w-4 mr-2" /> Add Warranty/Doc</Button>
        </div>

        {isLoading ? (
          <p className="text-center text-gray-500 py-8">Loading...</p>
        ) : (warranties ?? []).length === 0 ? (
          <Card><CardContent className="p-8 text-center"><FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No warranties or documents</p></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(warranties ?? []).map(w => {
              const d = daysUntil(w.warranty_end);
              const isExpired = d !== null && d < 0;
              const isExpiring = d !== null && d <= 30 && d >= 0;
              return (
                <Card key={w.id} className={isExpired ? 'border-red-300 dark:border-red-800' : isExpiring ? 'border-amber-300 dark:border-amber-800' : ''}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white capitalize">{w.doc_type.replace(/_/g, ' ')}</p>
                        {w.file_name && <p className="text-xs text-gray-500">{w.file_name}</p>}
                      </div>
                      {isExpired && <Badge variant="danger">Expired</Badge>}
                      {isExpiring && <Badge variant="warning">{d}d left</Badge>}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                      <p>Coverage: {formatDate(w.warranty_start)} - {formatDate(w.warranty_end)}</p>
                      {w.notes && <p className="text-xs text-gray-500">{w.notes}</p>}
                    </div>
                    {w.file_url && (
                      <Button variant="ghost" size="sm" className="mt-2" onClick={() => window.open(w.file_url, '_blank')}>
                        <Download className="h-3 w-3 mr-1" /> Download
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Warranty / Document</DialogTitle></DialogHeader>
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
            <div className="space-y-2">
              <Label>Document Type</Label>
              <Select value={form.doc_type} onValueChange={v => setForm(p => ({ ...p, doc_type: v as WarrantyDocType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="warranty_card">Warranty Card</SelectItem>
                  <SelectItem value="guarantee_certificate">Guarantee Certificate</SelectItem>
                  <SelectItem value="purchase_invoice">Purchase Invoice</SelectItem>
                  <SelectItem value="vendor_doc">Vendor Document</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Warranty Start</Label><Input type="date" value={form.warranty_start} onChange={e => setForm(p => ({ ...p, warranty_start: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Warranty End</Label><Input type="date" value={form.warranty_end} onChange={e => setForm(p => ({ ...p, warranty_end: e.target.value }))} /></div>
            </div>
            <div className="space-y-2"><Label>File URL</Label><Input value={form.file_url} onChange={e => setForm(p => ({ ...p, file_url: e.target.value }))} placeholder="https://..." required /></div>
            <div className="space-y-2"><Label>File Name</Label><Input value={form.file_name} onChange={e => setForm(p => ({ ...p, file_name: e.target.value }))} placeholder="warranty_card.pdf" /></div>
            <DialogFooter><Button type="submit" disabled={createWarranty.isPending}>{createWarranty.isPending ? 'Adding...' : 'Add Document'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
