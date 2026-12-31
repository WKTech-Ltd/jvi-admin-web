import type { ReactNode } from 'react';
import type { ApiError } from '@/lib/api';
import type { ApiResult } from '@/lib/use-api';
import { ErrorState, LoadingState } from './ui/states';

/** Ce que `useApi` a lu : le contenu, l'attente, ou l'échec à réessayer. */
export function ApiContent<T>({
  result: { data, error, loading, reload },
  errorText = ({ message }) => message,
  children,
}: {
  result: ApiResult<T>;
  /** Pour un écran où l'échec a un sens plus précis que son message. */
  errorText?: (error: ApiError) => string;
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
    return <ErrorState message={errorText(error)} onRetry={reload} />;
  }
  return <LoadingState />;
}
