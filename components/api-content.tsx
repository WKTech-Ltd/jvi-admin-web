import type { ReactNode } from 'react';
import type { ApiResult } from '@/lib/use-api';
import { ErrorState, LoadingState } from './ui/states';

/** Ce que `useApi` a lu : le contenu, l'attente, ou l'échec à réessayer. */
export function ApiContent<T>({
  result: { data, error, loading, reload },
  children,
}: {
  result: ApiResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (data) {
    // Estompé pendant un nouveau chargement : ces données vont changer.
    return (
      <div aria-busy={loading} className="aria-busy:opacity-50">
        {children(data)}
      </div>
    );
  }
  if (error && !loading) {
    return <ErrorState message={error.message} onRetry={reload} />;
  }
  return <LoadingState />;
}
