import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

/**
 * GET a URL into { data, loading, error, refetch }.
 * `fallback` is returned on failure — used by public sections that must render
 * even when the API is unreachable.
 */
export function useApi(url, { fallback = null, params, skip = false } = {}) {
  const [data, setData] = useState(fallback);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);

  // Params are compared by value so a fresh object literal per render does not
  // retrigger the effect on every keystroke.
  const paramsKey = JSON.stringify(params ?? null);

  const fetchData = useCallback(async () => {
    if (skip) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url, { params: JSON.parse(paramsKey) ?? undefined });
      setData(res.data);
    } catch (err) {
      setError(err.message);
      if (fallback !== null) setData(fallback);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fallback is a stable literal per call site.
  }, [url, paramsKey, skip]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData, setData };
}
