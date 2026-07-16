import { Loader2, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ className }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-primary-600', className)} />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20" role="status">
      <Spinner className="h-8 w-8" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div className={cn('animate-pulse rounded-sm bg-slate-200 dark:bg-slate-800', className)} />
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-4">
        <Icon className="h-7 w-7 text-slate-400" aria-hidden="true" />
      </div>
      <div>
        <p className="font-medium">{title}</p>
        {description && <p className="text-sm text-muted mt-1 max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-sm border border-accent-200 dark:border-accent-500/20 bg-accent-50 dark:bg-accent-950/30 p-4 text-sm">
      <p className="text-accent-700 dark:text-accent-300">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-accent-700 dark:text-accent-300 underline">
          Try again
        </button>
      )}
    </div>
  );
}
