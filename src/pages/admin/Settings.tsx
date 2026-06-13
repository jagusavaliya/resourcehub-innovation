import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { Settings as SettingsIcon, Moon, Building, Shield } from 'lucide-react';

export default function Settings() {
  const profile = useAuthStore(s => s.profile);
  const { darkMode, toggleDarkMode } = useThemeStore();

  return (
    <div>
      <Header title="Settings" subtitle="Manage your workspace preferences" />
      <div className="p-6 max-w-3xl space-y-6">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building className="h-5 w-5 text-blue-600" /> Organization</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Organization Name</Label><Input value={profile?.tenant_name || ''} disabled /></div>
            <div className="space-y-2"><Label>Your Role</Label><div className="flex items-center gap-2"><Shield className="h-4 w-4 text-blue-600" /><span className="text-sm font-medium text-gray-900 dark:text-white capitalize">{profile?.role || 'admin'}</span></div></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><SettingsIcon className="h-5 w-5 text-blue-600" /> Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-medium text-gray-900 dark:text-white">Dark Mode</p><p className="text-xs text-gray-500 dark:text-gray-400">Toggle between light and dark themes</p></div>
              <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Email</Label><Input value={profile?.email || ''} disabled /></div>
            <div className="space-y-2"><Label>Full Name</Label><Input value={profile?.full_name || ''} disabled /></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
