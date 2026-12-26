import type { ReactNode } from 'react';

const LAYOUT =
  'flex flex-col items-center justify-center gap-4 p-8 text-center';

export function LoadingState() {
  return (
    <div role="status" className={`${LAYOUT} text-muted`}>
      <span
        aria-hidden="true"
        className="size-8 rounded-full border-2 border-surface-3 border-t-primary motion-safe:animate-spin"
      />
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
      <button
        type="button"
        onClick={() => onRetry()}
        className="h-10 cursor-pointer rounded-md bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover"
      >
        Réessayer
      </button>
    </div>
  );
}
