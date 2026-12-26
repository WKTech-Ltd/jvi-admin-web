import type { ReactNode } from 'react';
import { Button } from './button';
import { Spinner } from './spinner';

const LAYOUT =
  'flex flex-col items-center justify-center gap-4 p-8 text-center';

export function LoadingState() {
  return (
    <div role="status" className={`${LAYOUT} text-muted`}>
      <Spinner className="size-8 border-surface-3 border-t-primary" />
      <p>Chargement…</p>
    </div>
  );
}

/** Aucune donnée à afficher : chaque écran dit laquelle manque. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <div className={`${LAYOUT} text-muted`}>{children}</div>;
}

export function ErrorState({
  message = 'Impossible de charger les données.',
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className={LAYOUT}>
      <p>{message}</p>
      <Button onClick={() => onRetry()}>Réessayer</Button>
    </div>
  );
}
