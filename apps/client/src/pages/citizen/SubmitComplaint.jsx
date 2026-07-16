import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Upload, X, Sparkles, ImageIcon } from 'lucide-react';
import { CATEGORIES, UPLOAD } from '@uc/shared';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Select, Label } from '@/components/ui/input';
import { PageHeader } from '@/components/dashboard/StatCard';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const EMPTY = { title: '', description: '', category: '', location: '', contactNumber: '' };

export default function SubmitComplaint() {
  const { user } = useAuth();
  const [form, setForm] = useState({ ...EMPTY, contactNumber: user?.phone || '' });
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Object URLs are created per file and must be released or they leak.
  useEffect(() => {
    return () => files.forEach((f) => URL.revokeObjectURL(f.preview));
  }, [files]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const addFiles = (incoming) => {
    const accepted = [];
    for (const file of incoming) {
      if (files.length + accepted.length >= UPLOAD.MAX_FILES) {
        toast.error(`You can attach up to ${UPLOAD.MAX_FILES} images`);
        break;
      }
      if (!UPLOAD.ALLOWED_MIME.includes(file.type)) {
        toast.error(`${file.name} is not a JPG, PNG or WebP image`);
        continue;
      }
      if (file.size > UPLOAD.MAX_FILE_BYTES) {
        toast.error(`${file.name} is larger than 5MB`);
        continue;
      }
      accepted.push(Object.assign(file, { preview: URL.createObjectURL(file) }));
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  };

  const removeFile = (index) => {
    setFiles((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      // multipart/form-data because the images ride along with the fields.
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => value && body.append(key, value));
      files.forEach((file) => body.append('images', file));

      const { data } = await api.post('/complaints', body);

      toast.success(`Complaint ${data.complaint.reference} submitted`, {
        description: data.complaint.department
          ? `Routed to ${data.complaint.department.name}.`
          : 'It will be routed shortly.',
      });
      navigate(`/complaints/${data.complaint.id}`, { replace: true });
    } catch (err) {
      if (err.details) {
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
        toast.error('Please check the highlighted fields');
      } else {
        toast.error(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Submit a complaint"
        description="Tell us what is wrong and where. Photos help our crews find and fix it faster."
      />

      <form onSubmit={submit} noValidate>
        <Card>
          <CardContent className="space-y-5 pt-5">
            <Input
              label="Title"
              placeholder="Garbage not collected on Main Street"
              value={form.title}
              onChange={set('title')}
              error={errors.title}
              hint="A short summary of the problem"
              required
            />

            <Textarea
              label="Description"
              rows={5}
              placeholder="Describe the problem, how long it has been there, and anything that makes it urgent."
              value={form.description}
              onChange={set('description')}
              error={errors.description}
              hint={`${form.description.length}/2000 characters`}
              required
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <Select
                label="Category"
                placeholder="Choose a category"
                options={CATEGORIES}
                value={form.category}
                onChange={set('category')}
                error={errors.category}
                hint="Not sure? Pick the closest — we'll route it correctly."
                required
              />
              <Input
                label="Location"
                placeholder="Street, landmark or ward"
                value={form.location}
                onChange={set('location')}
                error={errors.location}
                required
              />
            </div>

            <Input
              label="Contact number"
              type="tel"
              placeholder="+94 77 123 4567"
              value={form.contactNumber}
              onChange={set('contactNumber')}
              error={errors.contactNumber}
              hint="Optional — only used if the crew needs to reach you"
            />

            <div>
              <Label>Photos</Label>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(Array.from(e.dataTransfer.files));
                }}
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-8 text-center hover:border-primary-500 hover:bg-primary-50/40 dark:hover:bg-primary-500/5 transition-colors"
              >
                <Upload className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <span className="text-sm font-medium">Drop images here or click to browse</span>
                <span className="text-xs text-muted">
                  JPG, PNG or WebP · up to {UPLOAD.MAX_FILES} images · max 5MB each
                </span>
                <input
                  type="file"
                  accept={UPLOAD.ALLOWED_MIME.join(',')}
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    addFiles(Array.from(e.target.files));
                    // Reset so re-picking the same file still fires a change.
                    e.target.value = '';
                  }}
                />
              </label>

              {files.length > 0 && (
                <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {files.map((file, i) => (
                    <li key={i} className="group relative aspect-square overflow-hidden rounded-xl border">
                      <img src={file.preview} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        aria-label={`Remove ${file.name}`}
                        className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-slate-900/70 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex gap-3 rounded-xl bg-primary-50 dark:bg-primary-500/10 p-3.5">
              <Sparkles className="h-4 w-4 shrink-0 text-primary-600 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-primary-900 dark:text-primary-200 leading-relaxed">
                When you submit, your description and photos are read automatically to work out which
                department should handle this and how urgent it is. A council officer reviews that
                decision and can change it.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={loading}>
            {files.length > 0 && <ImageIcon className="h-4 w-4" />}
            Submit complaint
          </Button>
        </div>
      </form>
    </div>
  );
}
