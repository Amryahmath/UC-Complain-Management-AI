import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageLoader } from '@/components/ui/feedback';
import { PageHeader } from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';

// Keys are fixed here rather than rendered from whatever the API returns, so the
// form stays a form and not an arbitrary key/value editor.
const FIELDS = [
  { key: 'site.name', label: 'Council name' },
  { key: 'site.address', label: 'Address' },
  { key: 'site.phone', label: 'Phone' },
  { key: 'site.email', label: 'Email', type: 'email' },
  { key: 'site.hours', label: 'Working hours' },
];

export default function Settings() {
  const { data, loading } = useApi('/settings');
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  // Seed the form once the current values arrive.
  useEffect(() => {
    if (data?.settings) setForm(data.settings);
  }, [data]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/settings', form);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading settings…" />;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description="Contact details shown on the public site." />

      <Card>
        <CardHeader>
          <CardTitle>Council details</CardTitle>
          <CardDescription>These appear in the site footer and the assistant's answers.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            {FIELDS.map((field) => (
              <Input
                key={field.key}
                label={field.label}
                type={field.type || 'text'}
                value={form[field.key] || ''}
                onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
              />
            ))}
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving}>Save settings</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
