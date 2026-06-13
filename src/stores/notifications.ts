import { create } from 'zustand';
import type { Notification } from '@/types';
import { supabase } from '@/lib/supabase';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [], unreadCount: 0,

  fetchNotifications: async () => {
    const { data } = await supabase
      .from('notifications').select('*')
      .order('created_at', { ascending: false }).limit(50);
    const notifications = (data as Notification[]) ?? [];
    set({ notifications, unreadCount: notifications.filter(n => !n.read_status).length });
  },

  markAsRead: async (id) => {
    await supabase.from('notifications').update({ read_status: true }).eq('id', id);
    set((s) => ({
      notifications: s.notifications.map(n => n.id === id ? { ...n, read_status: true } : n),
      unreadCount: Math.max(0, s.unreadCount - 1),
    }));
  },

  markAllAsRead: async () => {
    const uid = (await supabase.auth.getUser()).data.user?.id;
    if (!uid) return;
    await supabase.from('notifications').update({ read_status: true }).eq('user_id', uid).eq('read_status', false);
    set((s) => ({
      notifications: s.notifications.map(n => ({ ...n, read_status: true })),
      unreadCount: 0,
    }));
  },
}));
