import { Link } from 'react-router-dom';
import { FileText, Clock, CheckCircle2, PlusCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/feedback';
import { StatCard, PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { formatDate } from '@/lib/utils';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { data, loading } = useApi('/dashboard');
  const cards = data?.cards;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user.name.split(' ')[0]}`}
        description="Your complaints and their progress."
        action={
          <Link to="/complaints/new">
            <Button>
              <PlusCircle className="h-4 w-4" />
              New complaint
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Submitted" value={cards?.total} icon={FileText} loading={loading} to="/dashboard/complaints" />
        <StatCard label="In progress" value={cards?.pending} icon={Clock} tone="accent" loading={loading} hint="Not yet resolved" to="/dashboard/complaints" />
        <StatCard label="Completed" value={(cards?.resolved ?? 0) + (cards?.closed ?? 0)} icon={CheckCircle2} tone="secondary" loading={loading} to="/dashboard/complaints" />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent complaints</CardTitle>
          <Link to="/dashboard/complaints" className="text-sm text-primary-600 hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {!loading && !data?.recent?.length ? (
            <EmptyState
              icon={FileText}
              title="You haven't submitted anything yet"
              description="Report a problem in your neighbourhood and we'll route it to the right department."
              action={
                <Link to="/complaints/new">
                  <Button>Submit a complaint</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y">
              {data?.recent?.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/complaints/${c.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {c.reference} · {formatDate(c.createdAt)}
                        {c.department && ` · ${c.department.name}`}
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
    </div>
  );
}
