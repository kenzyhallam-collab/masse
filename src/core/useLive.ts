import { liveQuery } from 'dexie';
import { useEffect, useState } from 'preact/hooks';

/**
 * Lit la base et se met à jour tout seul quand les données changent.
 * Renvoie `undefined` tant que la lecture n'est pas terminée.
 */
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = []): T | undefined {
  const [state, setState] = useState<{ value: T | undefined }>({ value: undefined });
  useEffect(() => {
    setState({ value: undefined });
    const sub = liveQuery(query).subscribe({
      next: (value) => setState({ value }),
      error: (err) => console.error('[useLive]', err),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state.value;
}
