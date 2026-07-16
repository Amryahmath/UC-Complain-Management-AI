import { useState, Suspense } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, FileText, PlusCircle, User, Building2, Users, HardHat,
  BarChart3, Settings, Images, Star, LogOut, Menu, X, Sun, Moon,
} from 'lucide-react';
import { ROLES } from '@uc/shared';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { cn, initials } from '@/lib/utils';
import { PageLoader } from '@/components/ui/feedback';
import NotificationBell from './NotificationBell';
import Chatbot from '@/components/chatbot/Chatbot';

const NAV_BY_ROLE = {
  [ROLES.CITIZEN]: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/complaints/new', label: 'Submit complaint', icon: PlusCircle },
    { to: '/dashboard/complaints', label: 'My complaints', icon: FileText },
    { to: '/dashboard/profile', label: 'Profile', icon: User },
  ],
  [ROLES.DEPARTMENT]: [
    { to: '/department', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/department/complaints', label: 'Complaints', icon: FileText },
    { to: '/department/workers', label: 'Workers', icon: HardHat },
    { to: '/department/analytics', label: 'Analytics', icon: BarChart3 },
  ],
  [ROLES.SUPER_ADMIN]: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'Complaints', icon: FileText },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/gallery', label: 'Gallery', icon: Images },
    { to: '/admin/reviews', label: 'Reviews', icon: Star },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};

const ROLE_LABEL = {
  [ROLES.CITIZEN]: 'Citizen',
  [ROLES.DEPARTMENT]: 'Department',
  [ROLES.SUPER_ADMIN]: 'Super Admin',
};

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const nav = NAV_BY_ROLE[user?.role] || [];

  const signOut = () => {
    logout();
    navigate('/', { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-2.5 px-5 h-16 border-b shrink-0">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-600 text-white">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold">UC Kinniya</span>
          <span className="block text-[10px] uppercase tracking-wider text-muted">
            {ROLE_LABEL[user?.role]}
          </span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {nav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-muted hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[var(--text-strong)]',
                  )
                }
              >
                <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t p-3">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600"
        >
          <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--surface-muted)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r bg-[var(--surface-raised)]">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setOpen(false)} />
          <aside className="relative w-64 bg-[var(--surface-raised)] border-r">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b glass px-4 sm:px-6">
          <button
            className="lg:hidden grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold">
              {user?.name}
            </p>
            <p className="truncate text-xs text-muted">{ROLE_LABEL[user?.role]}</p>
          </div>

          <button
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <NotificationBell />

          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-600 text-xs font-semibold text-white">
            {initials(user?.name || '')}
          </span>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          {/* Keeps the sidebar and header mounted while a lazy page loads. */}
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Citizens keep the assistant; staff have the real system instead. */}
      {user?.role === ROLES.CITIZEN && <Chatbot />}
    </div>
  );
}
