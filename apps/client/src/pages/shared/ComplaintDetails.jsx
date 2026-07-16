import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, MapPin, Phone, Calendar, User, Building2, HardHat,
  Sparkles, Send, CheckCircle2, X as XIcon,
} from 'lucide-react';
import { ROLES, COMPLAINT_STATUS, PRIORITY, STATUS_FLOW, STATUS_LABELS, PRIORITY_LABELS } from '@uc/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, Textarea } from '@/components/ui/input';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { PageLoader, ErrorState } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatDate, cn } from '@/lib/utils';

function Timeline({ history, status }) {
  // The rail shows the canonical flow; REJECTED is terminal and sits outside it.
  const reached = new Set(history.map((h) => h.status).filter(Boolean));
  const steps = status === COMPLAINT_STATUS.REJECTED ? [...STATUS_FLOW.slice(0, 1)] : STATUS_FLOW;

  return (
    <ol className="space-y-1">
      {steps.map((step, i) => {
        const done = reached.has(step);
        const current = status === step;
        const entry = [...history].reverse().find((h) => h.status === step);

        return (
          <li key={step} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
                  done
                    ? 'border-secondary-500 bg-secondary-500 text-white'
                    : 'border-slate-300 dark:border-slate-700',
                  current && 'ring-4 ring-secondary-500/20',
                )}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
              </span>
              {i < steps.length - 1 && (
                <span className={cn('w-0.5 flex-1 my-1', done ? 'bg-secondary-500' : 'bg-slate-200 dark:bg-slate-800')} />
              )}
            </div>
            <div className="pb-5 min-w-0">
              <p className={cn('text-sm font-medium', !done && 'text-muted')}>{STATUS_LABELS[step]}</p>
              {entry ? (
                <p className="mt-0.5 text-xs text-muted">
                  {formatDate(entry.createdAt, true)} · {entry.actor}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-muted">Pending</p>
              )}
            </div>
          </li>
        );
      })}

      {status === COMPLAINT_STATUS.REJECTED && (
        <li className="flex gap-3">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-accent-500 bg-accent-500 text-white">
            <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-accent-600">Rejected</p>
        </li>
      )}
    </ol>
  );
}

function Detail({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex gap-2.5">
      <Icon className="h-4 w-4 mt-0.5 shrink-0 text-muted" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="text-sm break-words">{value}</p>
      </div>
    </div>
  );
}

export default function ComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch, setData } = useApi(`/complaints/${id}`);

  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [assign, setAssign] = useState('');
  const [statusForm, setStatusForm] = useState({ status: '', note: '' });

  const isDepartment = user.role === ROLES.DEPARTMENT;
  const isAdmin = user.role === ROLES.SUPER_ADMIN;
  const isCitizen = user.role === ROLES.CITIZEN;

  // Workers only matter to staff, and only for this complaint's department.
  const { data: workerData } = useApi('/workers', { skip: !isDepartment && !isAdmin });
  const { data: deptData } = useApi('/departments', { skip: !isAdmin });

  if (loading) return <PageLoader label="Loading complaint…" />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const c = data.complaint;
  const ai = c.aiAnalysis;

  const run = async (fn, successMessage) => {
    setBusy(true);
    try {
      const { data: res } = await fn();
      if (res.complaint) setData({ complaint: res.complaint });
      else await refetch();
      toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    const ok = await run(() => api.post(`/complaints/${id}/comments`, { comment }), 'Comment added');
    if (ok) setComment('');
  };

  const assignWorker = async () => {
    if (!assign) return toast.error('Choose a worker first');
    const ok = await run(
      () => api.patch(`/complaints/${id}/assign`, { workerId: assign }),
      'Worker assigned and notified by email',
    );
    if (ok) setAssign('');
  };

  const updateStatus = async () => {
    if (!statusForm.status) return toast.error('Choose a status');
    const ok = await run(
      () => api.patch(`/complaints/${id}/status`, statusForm),
      `Marked as ${STATUS_LABELS[statusForm.status]}`,
    );
    if (ok) setStatusForm({ status: '', note: '' });
  };

  const workers = (workerData?.items || []).filter(
    (w) => !c.department || w.department?.id === c.department.id,
  );

  const staffStatuses = [
    COMPLAINT_STATUS.ASSIGNED,
    COMPLAINT_STATUS.IN_PROGRESS,
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.REJECTED,
    ...(isAdmin ? [COMPLAINT_STATUS.CLOSED] : []),
  ].map((v) => ({ value: v, label: STATUS_LABELS[v] }));

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted">{c.reference}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
              </div>

              <h1 className="mt-2 text-xl font-bold">{c.title}</h1>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{c.description}</p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Detail icon={MapPin} label="Location" value={c.location} />
                <Detail icon={Calendar} label="Submitted" value={formatDate(c.createdAt, true)} />
                <Detail icon={Building2} label="Department" value={c.department?.name || 'Not routed yet'} />
                <Detail icon={HardHat} label="Worker" value={c.worker ? `${c.worker.name}${c.worker.position ? ` — ${c.worker.position}` : ''}` : 'Not assigned'} />
                {!isCitizen && <Detail icon={User} label="Citizen" value={c.citizen?.name} />}
                {!isCitizen && <Detail icon={Phone} label="Contact" value={c.contactNumber || c.citizen?.phone} />}
              </div>

              {c.resolutionNote && (
                <div className="mt-5 rounded-sm bg-secondary-50 dark:bg-secondary-500/10 p-4">
                  <p className="text-xs font-medium text-secondary-700 dark:text-secondary-300">
                    Resolution note
                  </p>
                  <p className="mt-1 text-sm">{c.resolutionNote}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {c.images?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Photos ({c.images.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {c.images.map((img) => (
                    <a
                      key={img.id}
                      href={img.url}
                      target="_blank"
                      rel="noreferrer"
                      className="aspect-square overflow-hidden rounded-sm border hover:opacity-90"
                    >
                      <img src={img.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {c.history
                .filter((h) => h.comment)
                .map((h) => (
                  <div key={h.id} className="rounded-sm bg-(--surface-muted) p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{h.actor}</p>
                      <p className="text-xs text-muted">{formatDate(h.createdAt, true)}</p>
                    </div>
                    <p className="mt-1 text-sm">{h.comment}</p>
                  </div>
                ))}

              <form onSubmit={submitComment} className="pt-2">
                <Textarea
                  rows={3}
                  placeholder={isCitizen ? 'Add more information for the crew…' : 'Add a note for the citizen…'}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <div className="mt-2 flex justify-end">
                  <Button type="submit" size="sm" loading={busy} disabled={!comment.trim()}>
                    <Send className="h-4 w-4" />
                    Post comment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline history={c.history} status={c.status} />
            </CardContent>
          </Card>

          {ai && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary-600" aria-hidden="true" />
                  AI recommendation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Department</span>
                  <span className="font-medium text-right">{ai.suggestedDepartment?.name || 'None'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Priority</span>
                  <PriorityBadge priority={ai.priority} />
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Confidence</span>
                  <span className="font-medium">{Math.round(ai.confidence * 100)}%</span>
                </div>
                <div>
                  <p className="text-muted">Reason</p>
                  <p className="mt-0.5">{ai.reason}</p>
                </div>
                {ai.overridden && (
                  <p className="rounded-sm bg-accent-50 dark:bg-accent-500/10 px-2.5 py-1.5 text-xs text-accent-700 dark:text-accent-300">
                    A council officer has overridden this recommendation.
                  </p>
                )}
                <p className="text-[11px] text-muted">Model: {ai.model}</p>
              </CardContent>
            </Card>
          )}

          {(isDepartment || isAdmin) && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <Select
                    label="Assign a worker"
                    placeholder={workers.length ? 'Choose a worker' : 'No workers available'}
                    disabled={!workers.length}
                    options={workers.map((w) => ({
                      value: w.id,
                      label: `${w.name}${w.position ? ` — ${w.position}` : ''} (${w._count?.complaints ?? 0} open)`,
                    }))}
                    value={assign}
                    onChange={(e) => setAssign(e.target.value)}
                    hint={workers.length ? 'The worker is emailed the details automatically.' : undefined}
                  />
                  {!workers.length && (
                    <p className="mt-1 text-xs text-muted">
                      Add workers under{' '}
                      <Link to={isAdmin ? '/admin/departments' : '/department/workers'} className="text-primary-600 hover:underline">
                        Workers
                      </Link>{' '}
                      first.
                    </p>
                  )}
                  <Button className="mt-2 w-full" onClick={assignWorker} loading={busy} disabled={!assign}>
                    Assign and notify
                  </Button>
                </div>

                <div className="border-t pt-5">
                  <Select
                    label="Update status"
                    placeholder="Choose a status"
                    options={staffStatuses}
                    value={statusForm.status}
                    onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}
                  />
                  <Textarea
                    className="mt-2"
                    rows={2}
                    placeholder="Add a note (optional)"
                    value={statusForm.note}
                    onChange={(e) => setStatusForm((f) => ({ ...f, note: e.target.value }))}
                  />
                  <Button
                    className="mt-2 w-full"
                    variant="secondary"
                    onClick={updateStatus}
                    loading={busy}
                    disabled={!statusForm.status}
                  >
                    Update status
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* A citizen closes the loop only once the crew reports it resolved. */}
          {isCitizen && c.status === COMPLAINT_STATUS.RESOLVED && (
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm">
                  This complaint has been marked resolved. If the problem is fixed, you can close it.
                </p>
                <Button
                  className="mt-3 w-full"
                  variant="secondary"
                  loading={busy}
                  onClick={() =>
                    run(
                      () => api.patch(`/complaints/${id}/status`, { status: COMPLAINT_STATUS.CLOSED }),
                      'Complaint closed — thank you',
                    )
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm and close
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
