import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ROLES } from '@uc/shared';
import PublicLayout from '@/components/layout/PublicLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageLoader } from '@/components/ui/feedback';

import Landing from '@/pages/Landing';
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import ResetPassword from '@/pages/auth/ResetPassword';
import NotFound from '@/pages/NotFound';

// The signed-in half of the app — including Recharts — is split out so a
// visitor to the landing page never downloads it.
const DashboardLayout = lazy(() => import('@/components/dashboard/DashboardLayout'));
const CitizenDashboard = lazy(() => import('@/pages/citizen/CitizenDashboard'));
const SubmitComplaint = lazy(() => import('@/pages/citizen/SubmitComplaint'));
const Profile = lazy(() => import('@/pages/citizen/Profile'));
const DepartmentDashboard = lazy(() => import('@/pages/department/DepartmentDashboard'));
const Workers = lazy(() => import('@/pages/department/Workers'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const Departments = lazy(() => import('@/pages/admin/Departments'));
const Users = lazy(() => import('@/pages/admin/Users'));
const Settings = lazy(() => import('@/pages/admin/Settings'));
const GalleryAdmin = lazy(() => import('@/pages/admin/GalleryAdmin'));
const ReviewsAdmin = lazy(() => import('@/pages/admin/ReviewsAdmin'));
const ComplaintsList = lazy(() => import('@/pages/shared/ComplaintsList'));
const ComplaintDetails = lazy(() => import('@/pages/shared/ComplaintDetails'));
const Analytics = lazy(() => import('@/pages/shared/Analytics'));

/** Wraps a whole dashboard branch in its role guard, shared layout and chunk boundary. */
const roleArea = (roles) => (
  <ProtectedRoute roles={roles}>
    <Suspense fallback={<PageLoader />}>
      <DashboardLayout />
    </Suspense>
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Citizen */}
      <Route element={roleArea([ROLES.CITIZEN])}>
        <Route path="/dashboard" element={<CitizenDashboard />} />
        <Route path="/dashboard/complaints" element={<ComplaintsList basePath="/complaints" />} />
        <Route path="/dashboard/profile" element={<Profile />} />
        <Route path="/complaints/new" element={<SubmitComplaint />} />
        <Route path="/complaints/:id" element={<ComplaintDetails />} />
      </Route>

      {/* Department */}
      <Route element={roleArea([ROLES.DEPARTMENT])}>
        <Route path="/department" element={<DepartmentDashboard />} />
        <Route path="/department/complaints" element={<ComplaintsList basePath="/department/complaints" />} />
        <Route path="/department/complaints/:id" element={<ComplaintDetails />} />
        <Route path="/department/workers" element={<Workers />} />
        <Route path="/department/analytics" element={<Analytics />} />
      </Route>

      {/* Super Admin */}
      <Route element={roleArea([ROLES.SUPER_ADMIN])}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/complaints" element={<ComplaintsList basePath="/admin/complaints" />} />
        <Route path="/admin/complaints/:id" element={<ComplaintDetails />} />
        <Route path="/admin/departments" element={<Departments />} />
        <Route path="/admin/workers" element={<Workers />} />
        <Route path="/admin/users" element={<Users />} />
        <Route path="/admin/analytics" element={<Analytics />} />
        <Route path="/admin/gallery" element={<GalleryAdmin />} />
        <Route path="/admin/reviews" element={<ReviewsAdmin />} />
        <Route path="/admin/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
