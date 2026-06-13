import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { AppLayout } from '@/components/layout/AppLayout';

import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import ForgotPassword from '@/pages/auth/ForgotPassword';

import AdminDashboard from '@/pages/admin/Dashboard';
import Assets from '@/pages/admin/Assets';
import CreateAsset from '@/pages/admin/CreateAsset';
import AssetDetail from '@/pages/admin/AssetDetail';
import AssignAsset from '@/pages/admin/AssignAsset';
import ReturnAsset from '@/pages/admin/ReturnAsset';
import Maintenance from '@/pages/admin/Maintenance';
import Warranties from '@/pages/admin/Warranties';
import Subscriptions from '@/pages/admin/Subscriptions';
import Reports from '@/pages/admin/Reports';
import Employees from '@/pages/admin/Employees';
import AdminNotifications from '@/pages/admin/Notifications';
import Settings from '@/pages/admin/Settings';

import MyAssets from '@/pages/employee/MyAssets';
import RequestMaintenance from '@/pages/employee/RequestMaintenance';
import ReturnRequest from '@/pages/employee/ReturnRequest';
import LookupAsset from '@/pages/employee/LookupAsset';
import EmployeeNotifications from '@/pages/employee/Notifications';
import Profile from '@/pages/employee/Profile';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000, refetchOnWindowFocus: false } },
});

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: 'admin' | 'employee' }) {
  const { session, profile, initialized } = useAuthStore();

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="animate-pulse flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">AF</div>
          <span className="text-gray-600 dark:text-gray-400">Loading...</span>
        </div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;
  if (role && profile?.role !== role) {
    return <Navigate to={profile?.role === 'admin' ? '/admin' : '/employee'} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { session, profile } = useAuthStore();

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to={profile?.role === 'admin' ? '/admin' : '/employee'} replace /> : <Login />} />
      <Route path="/register" element={session ? <Navigate to={profile?.role === 'admin' ? '/admin' : '/employee'} replace /> : <Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/admin" element={<ProtectedRoute role="admin"><AppLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="assets" element={<Assets />} />
        <Route path="assets/create" element={<CreateAsset />} />
        <Route path="assets/:id" element={<AssetDetail />} />
        <Route path="custody/assign" element={<AssignAsset />} />
        <Route path="custody/return" element={<ReturnAsset />} />
        <Route path="maintenance" element={<Maintenance />} />
        <Route path="warranties" element={<Warranties />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="reports" element={<Reports />} />
        <Route path="employees" element={<Employees />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="/employee" element={<ProtectedRoute role="employee"><AppLayout /></ProtectedRoute>}>
        <Route index element={<MyAssets />} />
        <Route path="maintenance" element={<RequestMaintenance />} />
        <Route path="return" element={<ReturnRequest />} />
        <Route path="lookup" element={<LookupAsset />} />
        <Route path="notifications" element={<EmployeeNotifications />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  const initialize = useAuthStore(s => s.initialize);
  const darkMode = useThemeStore(s => s.darkMode);

  useEffect(() => { initialize(); }, [initialize]);
  useEffect(() => { document.documentElement.classList.toggle('dark', darkMode); }, [darkMode]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
