import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, HardHat, Mail, Phone } from 'lucide-react';
import { ROLES } from '@uc/shared';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Dialog, ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton, ErrorState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { initials } from '@/lib/utils';

const EMPTY = { name: '', email: '', phone: '', position: '', departmentId: '' };

export default function Workers() {
  const { user } = useAuth();
  const isAdmin = user.role === ROLES.SUPER_ADMIN;

  const { data, loading, error, refetch } = useApi('/workers');
  const { data: deptData } = useApi('/departments', { skip: !isAdmin });

  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((p) => ({ ...p, [key]: undefined }));
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (worker) => {
    setEditing(worker);
    setForm({
      name: worker.name,
      email: worker.email,
      phone: worker.phone || '',
      position: worker.position || '',
      departmentId: worker.department?.id || '',
    });
    setErrors({});
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      if (editing) {
        await api.patch(`/workers/${editing.id}`, form);
        toast.success(`${form.name} updated`);
      } else {
        await api.post('/workers', form);
        toast.success(`${form.name} added`);
      }
      setOpen(false);
      await refetch();
    } catch (err) {
      if (err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      else toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/workers/${deleting.id}`);
      toast.success(`${deleting.name} removed`);
      setDeleting(null);
      await refetch();
    } catch (err) {
      // The server refuses to remove a worker with open jobs — surface why.
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  const workers = data?.items || [];

  return (
    <div>
      <PageHeader
        title="Workers"
        description="The field team who carry out assigned complaints."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add worker
          </Button>
        }
      />

      {error && <ErrorState message={error} onRetry={refetch} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <Card>
          <EmptyState
            icon={HardHat}
            title="No workers yet"
            description="Add your field team so complaints can be assigned to them by name."
            action={<Button onClick={openNew}>Add your first worker</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <Card key={w.id} hover>
              <CardContent className="pt-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-600 text-sm font-semibold text-white">
                    {initials(w.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{w.name}</p>
                    <p className="truncate text-xs text-muted">{w.position || 'Field worker'}</p>
                    {isAdmin && w.department && (
                      <p className="mt-0.5 truncate text-xs text-primary-600">{w.department.name}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-muted">
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {w.email}
                  </p>
                  {w.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {w.phone}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <span className="rounded-full bg-(--surface-muted) px-2 py-0.5 text-xs">
                    {w._count?.complaints ?? 0} open
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(w)}
                      aria-label={`Edit ${w.name}`}
                      className="grid h-8 w-8 place-items-center rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleting(w)}
                      aria-label={`Remove ${w.name}`}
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

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add a worker'}
        description="Assignments are emailed to this address, so make sure it is correct."
      >
        <form onSubmit={save} className="space-y-4" noValidate>
          <Input label="Name" value={form.name} onChange={set('name')} error={errors.name} required />
          <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
            <Input label="Position" placeholder="Field Officer" value={form.position} onChange={set('position')} error={errors.position} />
          </div>

          {isAdmin && !editing && (
            <Select
              label="Department"
              placeholder="Choose a department"
              options={(deptData?.items || []).map((d) => ({ value: d.id, label: d.name }))}
              value={form.departmentId}
              onChange={set('departmentId')}
              error={errors.departmentId}
              required
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {editing ? 'Save changes' : 'Add worker'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Remove ${deleting?.name}?`}
        message="They will no longer appear when assigning complaints. Complaints they have already completed keep their record."
        confirmLabel="Remove worker"
      />
    </div>
  );
}
