import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, PlusCircle, FileText, ClipboardList,
  CreditCard, BarChart3, Users, Bell, Settings, Moon, Sun,
  QrCode, Wrench, ChevronLeft, ChevronRight, RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { useNotificationStore } from '@/stores/notifications';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

const adminNav = [
  { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Assets', path: '/admin/assets', icon: Package },
  { label: 'Create Asset', path: '/admin/assets/create', icon: PlusCircle },
  { label: 'Assign Asset', path: '/admin/custody/assign', icon: ClipboardList },
  { label: 'Return Asset', path: '/admin/custody/return', icon: RotateCcw },
  { label: 'Maintenance', path: '/admin/maintenance', icon: Wrench },
  { label: 'Warranties', path: '/admin/warranties', icon: FileText },
  { label: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
  { label: 'Employees', path: '/admin/employees', icon: Users },
  { label: 'Notifications', path: '/admin/notifications', icon: Bell },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
];

const employeeNav = [
  { label: 'My Assets', path: '/employee', icon: Package },
  { label: 'Request Maintenance', path: '/employee/maintenance', icon: Wrench },
  { label: 'Return Request', path: '/employee/return', icon: RotateCcw },
  { label: 'Lookup Asset', path: '/employee/lookup', icon: QrCode },
  { label: 'Notifications', path: '/employee/notifications', icon: Bell },
  { label: 'Profile', path: '/employee/profile', icon: Settings },
];

export function Sidebar() {
  const role = useAuthStore(s => s.profile?.role ?? 'employee');
  const location = useLocation();
  const profile = useAuthStore(s => s.profile);
  const { darkMode, toggleDarkMode } = useThemeStore();
  const unreadCount = useNotificationStore(s => s.unreadCount);
  const [collapsed, setCollapsed] = useState(false);
  const nav = role === 'admin' ? adminNav : employeeNav;

  return (
    <aside className={cn(
      'flex flex-col h-screen bg-white border-r border-gray-200 dark:bg-gray-950 dark:border-gray-800 transition-all duration-300',
      collapsed ? 'w-16' : 'w-64'
    )}>
      <div className="flex items-center h-16 px-4 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm shrink-0">AF</div>
          {!collapsed && <span className="text-lg font-bold text-gray-900 dark:text-white">AssetFlow</span>}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2">
        {nav.map(item => {
          const isActive = location.pathname === item.path || (item.path !== `/${role}` && location.pathname.startsWith(item.path));
          const Icon = item.icon;
          return (
            <Link
              key={item.path} to={item.path}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors mb-1',
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200'
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
              {item.label === 'Notifications' && unreadCount > 0 && !collapsed && (
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full px-2 py-0.5">{unreadCount}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-200 dark:border-gray-800 p-3 space-y-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleDarkMode} className="shrink-0">
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {profile?.full_name?.split(' ').map(n => n[0]).join('') || profile?.email?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{profile?.full_name || 'User'}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{profile?.tenant_name}</p>
              </div>
            </div>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} className="w-full justify-center">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  );
}
