import { useState } from 'react';
import { toast } from 'sonner';
import { Star, Eye, EyeOff, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { formatDate, initials, cn } from '@/lib/utils';

export default function ReviewsAdmin() {
  const { data, loading, refetch } = useApi('/reviews');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (review) => {
    try {
      await api.patch(`/reviews/${review.id}`, { isVisible: !review.isVisible });
      toast.success(review.isVisible ? 'Hidden from the landing page' : 'Published to the landing page');
      await refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/reviews/${deleting.id}`);
      toast.success('Review deleted');
      setDeleting(null);
      await refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items || [];
  const pending = items.filter((r) => !r.isVisible).length;

  return (
    <div>
      <PageHeader
        title="Reviews"
        description={
          pending
            ? `${pending} review${pending === 1 ? '' : 's'} waiting for approval.`
            : 'Citizen feedback shown on the landing page.'
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={Star} title="No reviews yet" description="Feedback left by citizens appears here for approval." />
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <Card key={r.id} className={cn(!r.isVisible && 'opacity-75')}>
              <CardContent className="pt-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-600 text-xs font-semibold text-white">
                    {initials(r.name)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{r.name}</p>
                      <div className="flex gap-0.5" aria-label={`${r.rating} out of 5`}>
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star
                            key={i}
                            className={i < r.rating ? 'h-3 w-3 fill-accent-500 text-accent-500' : 'h-3 w-3 text-slate-300 dark:text-slate-600'}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <Badge className={r.isVisible ? 'bg-secondary-100 text-secondary-700 dark:bg-secondary-500/20 dark:text-secondary-300' : 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300'}>
                        {r.isVisible ? 'Published' : 'Pending'}
                      </Badge>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed">{r.message}</p>
                    <p className="mt-2 text-xs text-muted">
                      {formatDate(r.createdAt)}
                      {r.user?.email && ` · ${r.user.email}`}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => toggle(r)}
                      aria-label={r.isVisible ? 'Hide review' : 'Publish review'}
                      title={r.isVisible ? 'Hide' : 'Publish'}
                      className="grid h-8 w-8 place-items-center rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {r.isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      onClick={() => setDeleting(r)}
                      aria-label="Delete review"
                      className="grid h-8 w-8 place-items-center rounded-sm text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete this review?"
        message="This cannot be undone."
      />
    </div>
  );
}
