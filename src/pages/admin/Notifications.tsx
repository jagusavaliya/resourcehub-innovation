import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNotificationStore } from '@/stores/notifications';
import { Bell, CheckCheck, Package, Shield, CreditCard, Wrench, AlertTriangle } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import type { NotificationType } from '@/types';

const typeIcons: Record<NotificationType, any> = {
  asset_assigned: Package, warranty_expiring: Shield, subscription_renewal: CreditCard,
  maintenance_update: Wrench, return_overdue: AlertTriangle,
};
const typeColors: Record<NotificationType, string> = {
  asset_assigned: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  warranty_expiring: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  subscription_renewal: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
  maintenance_update: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  return_overdue: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

export default function AdminNotifications() {
  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();
  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  return (
    <div>
      <Header title="Notifications" subtitle={`${unreadCount} unread`} />
      <div className="p-6 space-y-4">
        {unreadCount > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">{unreadCount} unread notifications</p>
            <Button variant="outline" size="sm" onClick={markAllAsRead}><CheckCheck className="h-4 w-4 mr-2" /> Mark All Read</Button>
          </div>
        )}
        {notifications.length === 0 ? (
          <Card><CardContent className="p-8 text-center"><Bell className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No notifications yet</p></CardContent></Card>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const Icon = typeIcons[n.type] || Bell;
              const color = typeColors[n.type] || 'bg-gray-100 text-gray-600';
              return (
                <Card key={n.id} className={`transition-colors ${!n.read_status ? 'border-l-4 border-l-blue-500' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${color}`}><Icon className="h-4 w-4" /></div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!n.read_status ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>{n.message}</p>
                        <p className="text-xs text-gray-500 mt-1">{formatDateTime(n.created_at)}</p>
                      </div>
                      {!n.read_status && <Button variant="ghost" size="sm" onClick={() => markAsRead(n.id)}>Mark Read</Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
