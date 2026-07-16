import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Building2, Power, Users, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton, ErrorState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';

const EMPTY = { name: '', username: '', password: '', email: '', description: '' };

export default function Departments() {
  const { data, loading, error, refetch } = useApi('/departments');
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

  const openEdit = (dept) => {
    setEditing(dept);
    // Password stays blank on edit — sending it empty leaves it unchanged.
    setForm({
      name: dept.name,
      username: dept.username,
      password: '',
      email: dept.email || '',
      description: dept.description || '',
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
        const { password, ...rest } = form;
        await api.patch(`/departments/${editing.id}`, password ? form : rest);
        toast.success(`${form.name} updated`);
      } else {
        await api.post('/departments', form);
        toast.success(`${form.name} created`);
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

  const toggleActive = async (dept) => {
    try {
      await api.patch(`/departments/${dept.id}/active`, { isActive: !dept.isActive });
      toast.success(`${dept.name} ${dept.isActive ? 'deactivated' : 'reactivated'}`);
      await refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/departments/${deleting.id}`);
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      await refetch();
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items || [];

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Departments cannot register themselves — you create their sign-in here."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            New department
          </Button>
        }
      />

      {error && <ErrorState message={error} onRetry={refetch} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Create departments so complaints can be routed to them."
            action={<Button onClick={openNew}>Create a department</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((d) => (
            <Card key={d.id} hover>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid h-10 w-10 place-items-center rounded-sm bg-primary-50 dark:bg-primary-500/10 text-primary-600">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge className={d.isActive ? 'bg-secondary-100 text-secondary-700 dark:bg-secondary-500/20 dark:text-secondary-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}>
                    {d.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                <p className="mt-3 font-semibold">{d.name}</p>
                <p className="text-xs text-muted">@{d.username}</p>
                {d.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-muted">{d.description}</p>
                )}

                <div className="mt-4 flex gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {d._count?.workers ?? 0} workers
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {d._count?.complaints ?? 0} complaints
                  </span>
                </div>

                <div className="mt-4 flex justify-end gap-1 border-t pt-3">
                  <button
                    onClick={() => toggleActive(d)}
                    aria-label={d.isActive ? `Deactivate ${d.name}` : `Reactivate ${d.name}`}
                    title={d.isActive ? 'Deactivate' : 'Reactivate'}
                    className="grid h-8 w-8 place-items-center rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => openEdit(d)}
                    aria-label={`Edit ${d.name}`}
                    className="grid h-8 w-8 place-items-center rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleting(d)}
                    aria-label={`Delete ${d.name}`}
                    className="grid h-8 w-8 place-items-center rounded-sm text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New department'}
        description={editing ? 'Leave the password blank to keep the current one.' : 'These credentials are how the department signs in.'}
      >
        <form onSubmit={save} className="space-y-4" noValidate>
          <Input label="Department name" placeholder="Waste Management" value={form.name} onChange={set('name')} error={errors.name} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Username" placeholder="waste_management" value={form.username} onChange={set('username')} error={errors.username} hint="Lowercase, numbers, underscores" required />
            <Input
              label="Password"
              type="password"
              placeholder={editing ? 'Unchanged' : 'At least 8 characters'}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              required={!editing}
            />
          </div>
          <Input label="Email" type="email" placeholder="waste@uckinniya.lk" value={form.email} onChange={set('email')} error={errors.email} />
          <Textarea label="Description" rows={2} placeholder="What this department handles" value={form.description} onChange={set('description')} error={errors.description} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editing ? 'Save changes' : 'Create department'}</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete ${deleting?.name}?`}
        message="This also removes its workers. A department that already has complaints on record cannot be deleted — deactivate it instead."
        confirmLabel="Delete department"
      />
    </div>
  );
}
