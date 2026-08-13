// =====================================================
//  useApi — small helper hook for fetching data from
//  the API client. Components use it to load data with
//  loading / error states without writing boilerplate.
// =====================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError } from './client';

export interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  status: number | null;
  reload: () => Promise<void>;
  setData: (next: T | null) => void;
}

export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = []
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const mounted = useRef(true);

  // Keep the latest fetcher accessible from reload() without re-creating
  // reload on every render. We update the ref in an effect (not during
  // render) so the strict react-hooks/refs lint rule is satisfied.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      if (mounted.current) {
        setData(result);
        setStatus(200);
      }
    } catch (err) {
      if (mounted.current) {
        if (err instanceof ApiClientError) {
          setError(err.message);
          setStatus(err.status);
        } else if (err instanceof Error) {
          setError(err.message);
          setStatus(null);
        } else {
          setError('Unknown error');
          setStatus(null);
        }
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    reload();
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, status, reload, setData };
}