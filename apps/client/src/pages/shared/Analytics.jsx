import { Sparkles, ShieldCheck, PencilLine, Gauge } from 'lucide-react';
import { ROLES } from '@uc/shared';
import { StatCard, PageHeader } from '@/components/dashboard/StatCard';
import { StatusChart, PriorityChart, DepartmentChart, CategoryChart, MonthlyChart } from '@/components/dashboard/Charts';
import { ErrorState } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';

export default function Analytics() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi('/dashboard/analytics');
  const isAdmin = user.role === ROLES.SUPER_ADMIN;
  const ai = data?.ai;

  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div>
      <PageHeader
        title="Analytics"
        description={isAdmin ? 'Complaint trends across the council.' : 'Trends for your department.'}
      />

      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="h-4 w-4 text-primary-600" aria-hidden="true" />
        AI triage performance
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Complaints analysed" value={ai?.analysed} icon={Sparkles} loading={loading} />
        <StatCard
          label="Routing accepted"
          value={ai?.acceptanceRate}
          icon={ShieldCheck}
          tone="secondary"
          loading={loading}
          hint="Share left unchanged by officers"
        />
        <StatCard label="Overridden" value={ai?.overridden} icon={PencilLine} tone="accent" loading={loading} hint="Changed by an officer" />
        <StatCard
          label="Average confidence"
          value={ai ? Math.round(ai.avgConfidence * 100) : 0}
          icon={Gauge}
          tone="slate"
          loading={loading}
          hint="How sure the model was"
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <StatusChart data={data?.byStatus} />
        <PriorityChart data={data?.byPriority} />
        <CategoryChart data={data?.byCategory} />
        {isAdmin ? <DepartmentChart data={data?.byDepartment} /> : <MonthlyChart data={data?.monthly} />}
      </div>

      {isAdmin && (
        <div className="mt-5">
          <MonthlyChart data={data?.monthly} />
        </div>
      )}
    </div>
  );
}
