import { Link } from 'react-router-dom';
import {
  Users, Building2, HardHat, FileText, Clock, Loader, CheckCircle2, XCircle,
  CalendarDays, TrendingUp,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/feedback';
import { StatCard, PageHeader } from '@/components/dashboard/StatCard';
import { StatusChart, PriorityChart, DepartmentChart, MonthlyChart } from '@/components/dashboard/Charts';
import { useApi } from '@/hooks/useApi';
import { formatDate, timeAgo } from '@/lib/utils';

export default function AdminDashboard() {
  const { data, loading } = useApi('/dashboard');
  const { data: analytics } = useApi('/dashboard/analytics');
  const cards = data?.cards;

  return (
    <div>
      <PageHeader title="Overview" description="Everything happening across UC Kinniya." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total citizens" value={cards?.citizens} icon={Users} loading={loading} to="/admin/users" />
        <StatCard label="Departments" value={cards?.departments} icon={Building2} tone="secondary" loading={loading} to="/admin/departments" />
        <StatCard label="Workers" value={cards?.workers} icon={HardHat} tone="accent" loading={loading} />
        <StatCard label="Total complaints" value={cards?.total} icon={FileText} tone="slate" loading={loading} to="/admin/complaints" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending" value={cards?.pending} icon={Clock} tone="slate" loading={loading} hint="Not yet resolved" />
        <StatCard label="In progress" value={cards?.inProgress} icon={Loader} tone="accent" loading={loading} />
        <StatCard label="Completed" value={(cards?.resolved ?? 0) + (cards?.closed ?? 0)} icon={CheckCircle2} tone="secondary" loading={loading} />
        <StatCard label="Rejected" value={cards?.rejected} icon={XCircle} tone="red" loading={loading} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <StatCard label="Today's complaints" value={cards?.today} icon={CalendarDays} loading={loading} hint="Received since midnight" />
        <StatCard label="This month" value={cards?.thisMonth} icon={TrendingUp} tone="secondary" loading={loading} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <StatusChart data={analytics?.byStatus} />
        <PriorityChart data={analytics?.byPriority} />
        <DepartmentChart data={analytics?.byDepartment} />
        <MonthlyChart data={analytics?.monthly} />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent complaints</CardTitle>
          <Link to="/admin/complaints" className="text-sm text-primary-600 hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {!loading && !data?.recent?.length ? (
            <EmptyState icon={FileText} title="No complaints yet" description="They will appear here as citizens submit them." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted">
                    <th className="pb-2 font-medium">Reference</th>
                    <th className="pb-2 font-medium">Title</th>
                    <th className="pb-2 font-medium">Department</th>
                    <th className="pb-2 font-medium">Priority</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data?.recent?.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--surface-muted)]">
                      <td className="py-3">
                        <Link to={`/admin/complaints/${c.id}`} className="font-mono text-xs text-primary-600 hover:underline">
                          {c.reference}
                        </Link>
                      </td>
                      <td className="py-3 max-w-[200px] truncate">{c.title}</td>
                      <td className="py-3 text-muted">{c.department?.name || '—'}</td>
                      <td className="py-3"><PriorityBadge priority={c.priority} /></td>
                      <td className="py-3"><StatusBadge status={c.status} /></td>
                      <td className="py-3 text-xs text-muted" title={formatDate(c.createdAt, true)}>
                        {timeAgo(c.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
