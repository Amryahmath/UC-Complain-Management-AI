import { useState } from 'react';
import { toast } from 'sonner';
import { Search, Users as UsersIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { ROLES } from '@uc/shared';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState, Skeleton, ErrorState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/lib/api';
import { formatDate, initials } from '@/lib/utils';

export default function Users() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);

  const { data, loading, error, refetch } = useApi('/users', {
    params: { search: debounced || undefined, role: role || undefined, page, limit: 12 },
  });

  const toggleActive = async (user) => {
    try {
      await api.patch(`/users/${user.id}/active`, { isActive: !user.isActive });
      toast.success(`${user.name} ${user.isActive ? 'deactivated' : 'reactivated'}`);
      await refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const items = data?.items || [];

  return (
    <div>
      <PageHeader
        title="Users"
        description={data ? `${data.total} registered account${data.total === 1 ? '' : 's'}` : 'Loading…'}
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name or email…"
                aria-label="Search users"
                className="h-10 w-full rounded-sm border border-slate-300 dark:border-slate-600 bg-(--surface) pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-primary-500"
              />
            </div>
          </div>
          <Select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            placeholder="All roles"
            options={[
              { value: ROLES.CITIZEN, label: 'Citizens' },
              { value: ROLES.SUPER_ADMIN, label: 'Super Admins' },
            ]}
            aria-label="Filter by role"
          />
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={refetch} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={UsersIcon} title="No users found" description="Try a different search or filter." />
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-5">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted">
                    <th className="pb-2 font-medium">Name</th>
                    <th className="pb-2 font-medium">Contact</th>
                    <th className="pb-2 font-medium">Role</th>
                    <th className="pb-2 font-medium">Complaints</th>
                    <th className="pb-2 font-medium">Joined</th>
                    <th className="pb-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((u) => (
                    <tr key={u.id} className="hover:bg-(--surface-muted)">
                      <td className="py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-600 text-[10px] font-semibold text-white">
                            {initials(u.name)}
                          </span>
                          <span className="font-medium">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3 text-muted">
                        <p>{u.email}</p>
                        {u.phone && <p className="text-xs">{u.phone}</p>}
                      </td>
                      <td className="py-3">
                        <Badge className={u.role === ROLES.SUPER_ADMIN ? 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}>
                          {u.role === ROLES.SUPER_ADMIN ? 'Super Admin' : 'Citizen'}
                        </Badge>
                      </td>
                      <td className="py-3 tabular-nums">{u._count?.complaints ?? 0}</td>
                      <td className="py-3 text-xs text-muted">{formatDate(u.createdAt)}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => toggleActive(u)}
                          className={
                            u.isActive
                              ? 'rounded-sm border px-2.5 py-1 text-xs hover:bg-accent-50 hover:text-accent-600 dark:hover:bg-accent-500/10'
                              : 'rounded-sm border border-accent-300 px-2.5 py-1 text-xs text-accent-600 hover:bg-secondary-50 hover:text-secondary-700 hover:border-secondary-300'
                          }
                        >
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {data?.pages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted">Page {data.page} of {data.pages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
