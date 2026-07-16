import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { cn } from '@/lib/utils';

const TONES = {
  primary: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400',
  secondary: 'bg-secondary-50 text-secondary-600 dark:bg-secondary-500/10 dark:text-secondary-400',
  accent: 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  red: 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-300',
};

export function StatCard({ label, value, icon: Icon, tone = 'primary', hint, to, loading }) {
  const body = (
    <Card hover={!!to} className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            // Counts are record data, so they take the mono face and line up
            // across the row regardless of digit width.
            <p className="record mt-1 text-2xl font-semibold">{value?.toLocaleString() ?? 0}</p>
          )}
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        {Icon && (
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-sm', TONES[tone])}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </div>
    </Card>
  );

  return to ? <Link to={to}>{body}</Link> : body;
}

export function PageHeader({ title, description, action }) {
  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 className="display text-2xl">{title}</h1>
        {description && <p className="mt-1.5 text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
