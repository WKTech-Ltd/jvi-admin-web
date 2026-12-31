import { useEffect, useState } from 'react';
import type { ApiError, ApiPath } from './api';
import { callWithSession } from './session';

interface Result<T> {
  path: ApiPath;
  attempt: number;
  data?: T;
  receivedAt?: string;
  error?: ApiError;
}

/** À donner à `ApiContent`, qui affiche le contenu, l'attente ou l'échec. */
export interface ApiResult<T> {
  data?: T;
  /** Quand `data` est arrivée, pour un écran où une lecture vieillit vite. */
  receivedAt?: string;
  error?: ApiError;
  loading: boolean;
  reload: () => void;
}

/**
 * Les données d'un écran, lues avec la session de l'admin : à l'ouverture, au
 * retour sur la page, quand `path` change et à chaque `reload()`.
 *
 * Pendant un nouveau chargement, les données précédentes restent là. Après un
 * échec il n'y en a plus : anciennes, elles pourraient tromper.
 *
 * Avec `null`, rien n'est lu : pour des données qui ne servent pas toujours.
 */
export function useApi<T>(path: ApiPath | null): ApiResult<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>();

  useEffect(() => {
    if (!path) return;
    // Une réponse en retard ne doit pas remplacer celle d'une autre page.
    let current = true;
    const receive = (outcome: Omit<Result<T>, 'path' | 'attempt'>) => {
      if (current) setResult({ path, attempt, ...outcome });
    };
    callWithSession<T>(path).then(
      (data) => receive({ data, receivedAt: new Date().toISOString() }),
      (error: ApiError) => receive({ error }),
    );
    return () => {
      current = false;
    };
  }, [path, attempt]);

  return {
    data: result?.data,
    receivedAt: result?.receivedAt,
    error: result?.error,
    loading:
      path !== null && (result?.path !== path || result.attempt !== attempt),
    reload: () => setAttempt((count) => count + 1),
  };
}
