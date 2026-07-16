import { COMPLAINT_STATUS } from '@uc/shared';
import { cn } from '@/lib/utils';

// The rail is the one place ordering is a real structural device: a complaint
// genuinely is a sequence, and the reader needs to know how far along it is.
const RAIL = [
  COMPLAINT_STATUS.SUBMITTED,
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
];

const STEP_INDEX = {
  SUBMITTED: 0,
  ASSIGNED: 1,
  IN_PROGRESS: 2,
  RESOLVED: 3,
  CLOSED: 3,
  REJECTED: -1,
};

export function StatusRail({ status, animate = false }) {
  const reached = STEP_INDEX[status] ?? 0;
  const done = status === COMPLAINT_STATUS.RESOLVED || status === COMPLAINT_STATUS.CLOSED;

  if (status === COMPLAINT_STATUS.REJECTED) {
    return <span className="record text-xs text-accent-600 dark:text-accent-300">rejected</span>;
  }

  return (
    <span className="flex items-center gap-[3px]" role="img" aria-label={`Step ${reached + 1} of 4`}>
      {RAIL.map((step, i) => {
        const filled = i <= reached;
        return (
          <span key={step} className="flex items-center gap-[3px]">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                filled
                  ? done
                    ? 'bg-secondary-500'
                    : 'bg-primary-500'
                  : 'bg-slate-300 dark:bg-slate-700',
                animate && filled && 'animate-[rail-in_.4s_ease-out_both]',
              )}
              style={animate && filled ? { animationDelay: `${400 + i * 110}ms` } : undefined}
            />
            {i < RAIL.length - 1 && (
              <span
                className={cn(
                  'h-px w-3',
                  i < reached
                    ? done
                      ? 'bg-secondary-500'
                      : 'bg-primary-500'
                    : 'bg-slate-300 dark:bg-slate-700',
                )}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}

function Row({ item, index }) {
  const outcome =
    item.days === null
      ? 'open'
      : item.days === 0
        ? 'same day'
        : `${item.days}d`;

  return (
    <li
      className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-(--border-subtle) px-4 py-2.5 last:border-0 sm:px-5"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className="record text-[11px] text-muted">{item.reference}</span>

      <span className="min-w-0 truncate text-[13px]">
        {item.department || item.category}
      </span>

      <span className="flex items-center gap-3">
        <StatusRail status={item.status} />
        <span
          className={cn(
            'record w-16 text-right text-[11px]',
            item.days === null ? 'text-muted' : 'text-secondary-600 dark:text-secondary-300',
          )}
        >
          {outcome}
        </span>
      </span>
    </li>
  );
}

/**
 * The council's public record. Carries no free text by design — titles and
 * locations are citizen-written and identify households. This shows how the
 * council performs, not what anyone reported.
 */
export default function Ledger({ items = [], loading }) {
  return (
    <div className="overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-raised) shadow-[var(--shadow-lift)]">
      <div className="flex items-center justify-between border-b border-(--border-subtle) px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-secondary-500 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-secondary-500" />
          </span>
          <span className="eyebrow">The open ledger</span>
        </div>
        <span className="record text-[10px] text-muted">LAST 12</span>
      </div>

      {loading ? (
        <ul>
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 border-b border-(--border-subtle) px-4 py-3 last:border-0 sm:px-5">
              <span className="h-2.5 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <span className="h-2.5 flex-1 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        // Honest rather than seeded with fiction: an empty council record says so.
        <p className="px-5 py-10 text-center text-[13px] text-muted">
          No complaints filed yet. The first one to arrive appears here.
        </p>
      ) : (
        <ul>
          {items.map((item, i) => (
            <Row key={item.reference} item={item} index={i} />
          ))}
        </ul>
      )}

      <p className="border-t border-(--border-subtle) bg-(--surface-muted) px-4 py-2.5 text-[11px] text-muted sm:px-5">
        Every complaint the council receives, as it moves. No names, no addresses.
      </p>
    </div>
  );
}
