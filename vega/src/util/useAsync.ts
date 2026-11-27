// SPDX-License-Identifier: GPL-2.0-only
import {DependencyList, useCallback, useEffect, useRef, useState} from 'react';

export interface AsyncState<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  reload: () => void;
}

/** Runs an async loader when deps change and drops results from stale runs. */
export function useAsync<T>(loader: () => Promise<T>, deps: DependencyList): AsyncState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const run = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps);

  const reload = useCallback(() => {
    const id = ++run.current;
    setLoading(true);
    setError(undefined);
    load()
      .then(result => {
        if (id === run.current) {
          setData(result);
        }
      })
      .catch(e => {
        if (id === run.current) {
          setError(e);
        }
      })
      .finally(() => {
        if (id === run.current) {
          setLoading(false);
        }
      });
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {data, error, loading, reload};
}
