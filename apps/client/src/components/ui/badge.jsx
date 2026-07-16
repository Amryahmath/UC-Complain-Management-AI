import { STATUS_LABELS, PRIORITY_LABELS } from '@uc/shared';
import { cn, STATUS_STYLES, PRIORITY_STYLES } from '@/lib/utils';

export function Badge({ className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }) {
  return (
    <Badge className={cn(STATUS_STYLES[status], className)}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }) {
  return (
    <Badge className={cn(PRIORITY_STYLES[priority], className)}>
      {/* A filled dot keeps priority distinguishable without relying on colour alone. */}
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {PRIORITY_LABELS[priority] || priority}
    </Badge>
  );
}
