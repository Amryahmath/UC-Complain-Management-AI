import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { User, Building2 } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { dashboardPath } from '@/lib/roles';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'citizen', label: 'Citizen / Admin', icon: User },
  { id: 'department', label: 'Department', icon: Building2 },
];

export default function Login() {
  const [tab, setTab] = useState('citizen');
  const [form, setForm] = useState({ email: '', password: '', username: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, loginDepartment } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  useEffect(() => {
    if (params.get('expired')) toast.info('Your session expired. Please sign in again.');
  }, [params]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        tab === 'citizen'
          ? await login({ email: form.email, password: form.password })
          : await loginDepartment({ username: form.username, password: form.password });

      toast.success(`Welcome back, ${user.name}`);
      // Return the user to the page that bounced them here, if any.
      const to = location.state?.from?.pathname || dashboardPath(user.role);
      navigate(to, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Access your complaints and track their progress."
      footer={
        <>
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-primary-600 hover:underline">
            Register
          </Link>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1 rounded-sm bg-(--surface-muted) p-1 mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setError('');
            }}
            className={cn(
              'flex items-center justify-center gap-2 rounded-sm py-2 text-sm font-medium transition-colors',
              tab === t.id ? 'bg-(--surface-raised) shadow-sm' : 'text-muted hover:text-current',
            )}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        {tab === 'citizen' ? (
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={set('email')}
            required
          />
        ) : (
          <Input
            label="Username"
            autoComplete="username"
            placeholder="waste_management"
            value={form.username}
            onChange={set('username')}
            required
          />
        )}

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={set('password')}
          required
        />

        {error && (
          <p className="rounded-sm bg-accent-50 dark:bg-accent-500/10 px-3 py-2 text-sm text-accent-600 dark:text-accent-300">
            {error}
          </p>
        )}

        {tab === 'citizen' && (
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-sm text-primary-600 hover:underline">
              Forgot password?
            </Link>
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
