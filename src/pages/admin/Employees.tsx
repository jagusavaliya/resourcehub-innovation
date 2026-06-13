import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useAuthStore } from '@/stores/auth';
import { supabase } from '@/lib/supabase';
import { Plus, Shield } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';

interface EmployeeInfo { id: string; email: string; full_name: string | null; role: string; created_at: string; }

export default function Employees() {
  const [employees, setEmployees] = useState<EmployeeInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', password: '', full_name: '', role: 'employee' });
  const tenantId = useAuthStore(s => s.profile?.tenant_id);

  useEffect(() => {
    if (!tenantId) return;
    (async () => {
      const { data: members } = await supabase.from('tenant_members').select('user_id, role, created_at').eq('tenant_id', tenantId!);
      if (members && members.length > 0) {
        const results: EmployeeInfo[] = members.map((m: any) => ({
          id: m.user_id, email: '', full_name: null, role: m.role, created_at: m.created_at,
        }));
        try {
          const { data: { users } } = await supabase.auth.admin.listUsers();
          if (users) {
            const memberIds = members.map((m: any) => m.user_id);
            const matchedUsers = users.filter(u => memberIds.includes(u.id));
            for (const r of results) {
              const u = matchedUsers.find(u => u.id === r.id);
              if (u) { r.email = u.email ?? ''; r.full_name = u.user_metadata?.full_name ?? null; }
            }
          }
        } catch {}
        setEmployees(results);
      }
      setLoading(false);
    })();
  }, [tenantId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: inviteForm.email, password: inviteForm.password,
        options: { data: { full_name: inviteForm.full_name } },
      });
      if (error) throw error;
      if (data.user) {
        await supabase.from('tenant_members').insert({ user_id: data.user.id, tenant_id: tenantId, role: inviteForm.role });
        setEmployees(prev => [...prev, {
          id: data.user!.id, email: inviteForm.email, full_name: inviteForm.full_name || null,
          role: inviteForm.role, created_at: new Date().toISOString(),
        }]);
        setShowInvite(false);
        setInviteForm({ email: '', password: '', full_name: '', role: 'employee' });
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div>
      <Header title="Employees" subtitle="Manage team members and roles" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{employees.length} team members</p>
          <Button onClick={() => setShowInvite(true)}><Plus className="h-4 w-4 mr-2" /> Invite Member</Button>
        </div>

        {loading ? <p className="text-center text-gray-500 py-8">Loading...</p> : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Email</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Role</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map(emp => (
                      <tr key={emp.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{emp.full_name || 'Unknown'}</td>
                        <td className="py-3 px-4 text-gray-500">{emp.email || emp.id.slice(0, 8) + '...'}</td>
                        <td className="py-3 px-4"><Badge className={getStatusColor(emp.role === 'admin' ? 'active' : 'available')}><Shield className="h-3 w-3 mr-1" />{emp.role}</Badge></td>
                        <td className="py-3 px-4 text-gray-500">{formatDate(emp.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={showInvite} onOpenChange={setShowInvite}>
        <DialogContent>
          <DialogHeader><DialogTitle>Invite Team Member</DialogTitle></DialogHeader>
          <form onSubmit={handleInvite} className="space-y-4">
            <div className="space-y-2"><Label>Full Name</Label><Input value={inviteForm.full_name} onChange={e => setInviteForm(p => ({ ...p, full_name: e.target.value }))} required /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={inviteForm.email} onChange={e => setInviteForm(p => ({ ...p, email: e.target.value }))} required /></div>
            <div className="space-y-2"><Label>Password</Label><Input type="password" value={inviteForm.password} onChange={e => setInviteForm(p => ({ ...p, password: e.target.value }))} required minLength={6} /></div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={inviteForm.role} onValueChange={v => setInviteForm(p => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="employee">Employee</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent>
              </Select>
            </div>
            <DialogFooter><Button type="submit">Send Invite</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
