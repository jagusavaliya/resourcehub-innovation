import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useMyAssets } from '@/hooks/useCustody';
import { useMaintenanceRequests, useCreateMaintenanceRequest } from '@/hooks/useMaintenance';
import { Send, CheckCircle } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export default function RequestMaintenance() {
  const { data: myAssets } = useMyAssets();
  const { data: myRequests } = useMaintenanceRequests();
  const createReq = useCreateMaintenanceRequest();
  const [form, setForm] = useState({ asset_id: '', issue_title: '', issue_description: '', priority: 'medium' });
  const [success, setSuccess] = useState(false);
  const assets = (myAssets ?? []).map((e: any) => e.hardware_assets).filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createReq.mutateAsync({
      asset_id: form.asset_id, issue_title: form.issue_title,
      issue_description: form.issue_description || undefined, priority: form.priority,
    });
    setSuccess(true);
    setForm({ asset_id: '', issue_title: '', issue_description: '', priority: 'medium' });
  };

  return (
    <div>
      <Header title="Request Maintenance" subtitle="Report an issue with an assigned asset" />
      <div className="p-6 max-w-3xl space-y-6">
        {success && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
            <CheckCircle className="h-4 w-4" /> Maintenance request submitted successfully
          </div>
        )}
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Select Asset *</Label>
                <Select value={form.asset_id} onValueChange={v => setForm(p => ({ ...p, asset_id: v }))} required>
                  <SelectTrigger><SelectValue placeholder="Choose an assigned asset" /></SelectTrigger>
                  <SelectContent>
                    {assets.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.asset_code} - {a.asset_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Issue Title *</Label><Input value={form.issue_title} onChange={e => setForm(p => ({ ...p, issue_title: e.target.value }))} required placeholder="Brief description of the issue" /></div>
              <div className="space-y-2"><Label>Description</Label><Textarea value={form.issue_description} onChange={e => setForm(p => ({ ...p, issue_description: e.target.value }))} placeholder="Detailed description..." rows={3} /></div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={createReq.isPending}><Send className="h-4 w-4 mr-2" />{createReq.isPending ? 'Submitting...' : 'Submit Request'}</Button>
            </form>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">My Requests</h2>
          {(myRequests ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">No maintenance requests submitted</p>
          ) : (
            <div className="space-y-2">
              {(myRequests ?? []).map(req => (
                <Card key={req.id}><CardContent className="p-4 flex items-center justify-between">
                  <div><p className="font-medium text-gray-900 dark:text-white">{req.issue_title}</p><p className="text-xs text-gray-500">{formatDate(req.created_at)}</p></div>
                  <Badge className={getStatusColor(req.status)}>{req.status.replace('_', ' ')}</Badge>
                </CardContent></Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
