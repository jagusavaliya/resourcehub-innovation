import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { UserProfile, UserRole } from '@/types';
import type { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  signUp: (email: string, password: string, fullName: string, tenantName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  getRole: () => UserRole;
  getTenantId: () => string | null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null, session: null, profile: null, loading: true, initialized: false,

  initialize: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    set({ session, user: session?.user ?? null });

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null });
      if (session?.user) {
        (async () => { await get().fetchProfile(); })();
      } else {
        set({ profile: null });
      }
    });

    if (session?.user) await get().fetchProfile();
    set({ loading: false, initialized: true });
  },

  signUp: async (email, password, fullName, tenantName) => {
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name: fullName } },
    });
    if (error) throw error;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User creation failed');

    const slug = tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants').insert({ name: tenantName, slug }).select().single();
    if (tenantError) throw tenantError;

    const { error: memberError } = await supabase
      .from('tenant_members').insert({ user_id: user.id, tenant_id: tenant.id, role: 'admin' });
    if (memberError) throw memberError;

    await get().fetchProfile();
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await get().fetchProfile();
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    set({ user: null, session: null, profile: null });
  },

  fetchProfile: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('tenant_members')
      .select('role, tenant_id, tenants(name)')
      .eq('user_id', user.id)
      .maybeSingle();

    if (membership) {
      const t = membership.tenants as unknown as { name: string };
      set({
        profile: {
          id: user.id,
          email: user.email ?? '',
          full_name: user.user_metadata?.full_name ?? null,
          avatar_url: user.user_metadata?.avatar_url ?? null,
          role: membership.role as UserRole,
          tenant_id: membership.tenant_id,
          tenant_name: t?.name ?? '',
        },
      });
    }
  },

  getRole: () => get().profile?.role ?? 'employee',
  getTenantId: () => get().profile?.tenant_id ?? null,
}));
