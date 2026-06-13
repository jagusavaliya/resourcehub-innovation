import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { Shield, Building, Moon } from 'lucide-react';

export default function Profile() {
  const profile = useAuthStore(s => s.profile);
  const { darkMode, toggleDarkMode } = useThemeStore();

  return (
    <div>
      <Header title="Profile" subtitle="Your account information" />
      <div className="p-6 max-w-3xl space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-xl">
                  {profile?.full_name?.split(' ').map(n => n[0]).join('') || profile?.email?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{profile?.full_name || 'User'}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">{profile?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building className="h-5 w-5 text-blue-600" /> Organization</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Organization</Label><Input value={profile?.tenant_name || ''} disabled /></div>
            <div className="space-y-2"><Label>Role</Label><div className="flex items-center gap-2"><Shield className="h-4 w-4 text-blue-600" /><span className="text-sm font-medium text-gray-900 dark:text-white capitalize">{profile?.role || 'employee'}</span></div></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                <div><p className="text-sm font-medium text-gray-900 dark:text-white">Dark Mode</p><p className="text-xs text-gray-500">Toggle theme</p></div>
              </div>
              <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
