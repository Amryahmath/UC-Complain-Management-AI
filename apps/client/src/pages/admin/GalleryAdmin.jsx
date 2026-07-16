import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, Eye, EyeOff, ImageIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const EMPTY = { title: '', category: '', url: '', sortOrder: 0 };

export default function GalleryAdmin() {
  const { data, loading, refetch } = useApi('/gallery');
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((p) => ({ ...p, [key]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api.post('/gallery', { ...form, sortOrder: Number(form.sortOrder) || 0 });
      toast.success('Image added');
      setOpen(false);
      setForm(EMPTY);
      await refetch();
    } catch (err) {
      if (err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      else toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (item) => {
    try {
      await api.patch(`/gallery/${item.id}`, { isVisible: !item.isVisible });
      await refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/gallery/${deleting.id}`);
      toast.success('Image removed');
      setDeleting(null);
      await refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items || [];

  return (
    <div>
      <PageHeader
        title="Gallery"
        description="Images shown on the public landing page."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add image
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={ImageIcon}
            title="No images yet"
            description="Add images by URL. They appear in the gallery section of the landing page."
            action={<Button onClick={() => setOpen(true)}>Add an image</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <Card key={item.id} className={cn('overflow-hidden', !item.isVisible && 'opacity-60')}>
              <div className="aspect-video bg-(--surface-muted)">
                {/* A broken or placeholder URL must not blow out the card. */}
                <img
                  src={item.url}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <CardContent className="pt-3">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted">{item.category}</p>
                <div className="mt-3 flex justify-end gap-1 border-t pt-2">
                  <button
                    onClick={() => toggle(item)}
                    aria-label={item.isVisible ? 'Hide' : 'Show'}
                    className="grid h-8 w-8 place-items-center rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {item.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => setDeleting(item)}
                    aria-label={`Delete ${item.title}`}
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
        title="Add a gallery image"
        description="Paste an image URL. Uploads move to S3 in a later phase."
      >
        <form onSubmit={save} className="space-y-4" noValidate>
          <Input label="Title" placeholder="Kinniya Main Road" value={form.title} onChange={set('title')} error={errors.title} required />
          <Input label="Category" placeholder="Roads" value={form.category} onChange={set('category')} error={errors.category} required />
          <Input label="Image URL" placeholder="https://… or /uploads/…" value={form.url} onChange={set('url')} error={errors.url} required />
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={set('sortOrder')} error={errors.sortOrder} hint="Lower numbers appear first" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Add image</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete "${deleting?.title}"?`}
        message="It will be removed from the landing page gallery."
      />
    </div>
  );
}
