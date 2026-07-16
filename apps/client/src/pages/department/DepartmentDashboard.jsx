import { Link } from 'react-router-dom';
import { Clock, UserCheck, Loader, CheckCircle2, HardHat, FileText, AlertTriangle } from 'lucide-react';
import { PRIORITY } from '@uc/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/feedback';
import { StatCard, PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { timeAgo } from '@/lib/utils';

export default function DepartmentDashboard() {
  const { user } = useAuth();
  const { data, loading } = useApi('/dashboard');
  const { data: workerData } = useApi('/workers');
  const cards = data?.cards;

  const urgent = (cards?.critical ?? 0) + (cards?.high ?? 0);

  return (
    <div>
      <PageHeader title={user.name} description="Complaints routed to your department." />

      {urgent > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-accent-300 dark:border-accent-500/40 bg-accent-50 dark:bg-accent-500/10 p-4">
          <AlertTriangle className="h-5 w-5 shrink-0 text-accent-600" aria-hidden="true" />
          <p className="text-sm">
            <span className="font-semibold">{urgent}</span> complaint{urgent === 1 ? '' : 's'} marked
            high or critical priority.{' '}
            <Link to="/department/complaints?priority=CRITICAL" className="font-medium text-accent-700 dark:text-accent-300 hover:underline">
              Review them
            </Link>
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending" value={cards?.submitted} icon={Clock} tone="slate" loading={loading} hint="Awaiting a worker" />
        <StatCard label="Assigned" value={cards?.assigned} icon={UserCheck} loading={loading} />
        <StatCard label="In progress" value={cards?.inProgress} icon={Loader} tone="accent" loading={loading} />
        <StatCard label="Completed" value={(cards?.resolved ?? 0) + (cards?.closed ?? 0)} icon={CheckCircle2} tone="secondary" loading={loading} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Critical priority" value={cards?.critical} tone="red" loading={loading} />
        <StatCard label="High priority" value={cards?.high} tone="accent" loading={loading} />
        <StatCard label="Medium priority" value={cards?.medium} loading={loading} />
        <StatCard label="Low priority" value={cards?.low} tone="slate" loading={loading} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent complaints</CardTitle>
            <Link to="/department/complaints" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {!loading && !data?.recent?.length ? (
              <EmptyState icon={FileText} title="Nothing routed here yet" description="New complaints for your department will appear here." />
            ) : (
              <ul className="divide-y">
                {data?.recent?.map((c) => (
                  <li key={c.id}>
                    <Link to={`/department/complaints/${c.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{c.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {c.reference} · {c.citizen?.name} · {timeAgo(c.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Workers ({cards?.workers ?? 0})</CardTitle>
            <Link to="/department/workers" className="text-sm text-primary-600 hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {!workerData?.items?.length ? (
              <EmptyState
                icon={HardHat}
                title="No workers yet"
                description="Add workers so you can assign complaints to them."
              />
            ) : (
              <ul className="space-y-3">
                {workerData.items.slice(0, 6).map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{w.name}</p>
                      <p className="truncate text-xs text-muted">{w.position || 'Field worker'}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-xs">
                      {w._count?.complaints ?? 0} open
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
