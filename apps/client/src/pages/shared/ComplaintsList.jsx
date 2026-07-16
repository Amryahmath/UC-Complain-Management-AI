import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, ImageIcon, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { ROLES, COMPLAINT_STATUS, PRIORITY, CATEGORIES, STATUS_LABELS, PRIORITY_LABELS } from '@uc/shared';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { EmptyState, Skeleton, ErrorState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuth } from '@/context/AuthContext';
import { api, tokenStore } from '@/lib/api';
import { formatDate } from '@/lib/utils';

const statusOptions = Object.values(COMPLAINT_STATUS).map((v) => ({ value: v, label: STATUS_LABELS[v] }));
const priorityOptions = Object.values(PRIORITY).map((v) => ({ value: v, label: PRIORITY_LABELS[v] }));

/**
 * One list for every role. The API scopes rows by the caller's role, so the
 * only difference here is which columns and controls make sense to show.
 */
export default function ComplaintsList({ basePath }) {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ status: '', priority: '', category: '', sort: 'newest' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Debounced so typing does not fire a request per keystroke.
  const debouncedSearch = useDebounce(search, 400);

  const { data, loading, error, refetch } = useApi('/complaints', {
    params: { ...filters, search: debouncedSearch || undefined, page, limit: 10 },
  });

  const isStaff = user.role !== ROLES.CITIZEN;
  const items = data?.items || [];

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1); // A new filter invalidates the current page number.
  };

  const exportCsv = async () => {
    // Blob download rather than a plain link: the endpoint needs the auth header.
    const res = await api.get('/dashboard/export', { params: filters, responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `uc-kinniya-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Complaints"
        description={
          data ? `${data.total} complaint${data.total === 1 ? '' : 's'} found` : 'Loading…'
        }
        action={
          isStaff ? (
            <Button variant="outline" onClick={exportCsv} disabled={!items.length}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          ) : (
            <Link to="/complaints/new">
              <Button>New complaint</Button>
            </Link>
          )
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search reference, title or location…"
                aria-label="Search complaints"
                className="h-10 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[var(--surface)] pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-primary-500"
              />
            </div>
          </div>
          <Select value={filters.status} onChange={setFilter('status')} placeholder="All statuses" options={statusOptions} aria-label="Filter by status" />
          <Select value={filters.priority} onChange={setFilter('priority')} placeholder="All priorities" options={priorityOptions} aria-label="Filter by priority" />
          <Select value={filters.category} onChange={setFilter('category')} placeholder="All categories" options={CATEGORIES} aria-label="Filter by category" />
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={refetch} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="No complaints found"
            description={
              search || filters.status || filters.priority
                ? 'Try clearing the filters or searching for something else.'
                : user.role === ROLES.CITIZEN
                  ? 'When you submit a complaint it will appear here.'
                  : 'Nothing has been routed to you yet.'
            }
            action={
              user.role === ROLES.CITIZEN && (
                <Link to="/complaints/new">
                  <Button>Submit a complaint</Button>
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <Link key={c.id} to={`${basePath}/${c.id}`} className="block">
              <Card hover className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted">{c.reference}</span>
                      <StatusBadge status={c.status} />
                      <PriorityBadge priority={c.priority} />
                      {c._count?.images > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <ImageIcon className="h-3 w-3" aria-hidden="true" />
                          {c._count.images}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate font-medium">{c.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {c.category} · {c.location} · {formatDate(c.createdAt)}
                      {isStaff && c.citizen && ` · by ${c.citizen.name}`}
                    </p>
                  </div>

                  <div className="shrink-0 text-right text-xs">
                    {c.department && <p className="font-medium">{c.department.name}</p>}
                    <p className="text-muted">
                      {c.worker ? `Worker: ${c.worker.name}` : 'No worker assigned'}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {data?.pages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted">
            Page {data.page} of {data.pages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
