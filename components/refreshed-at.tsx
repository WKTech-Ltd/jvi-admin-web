import { RefreshCw } from 'lucide-react';
import { formatDateTime } from '@/lib/format-date';
import type { ApiResult } from '@/lib/use-api';

/**
 * L'heure des chiffres, et le bouton pour les relire. Une heure plutôt qu'une
 * durée : « il y a 1 min » deviendrait faux sur un écran laissé ouvert.
 */
export function RefreshedAt({
  result: { receivedAt, loading, reload },
}: {
  result: ApiResult<unknown>;
}) {
  if (!receivedAt) return null;
  return (
    <div className="flex items-center gap-2 text-label">
      <p>Mis à jour : {formatDateTime(receivedAt)}</p>
      <button
        type="button"
        aria-label="Actualiser"
        title="Actualiser"
        aria-busy={loading}
        disabled={loading}
        onClick={reload}
        className="group flex size-6 cursor-pointer items-center justify-center rounded-sm border border-primary text-primary hover:bg-surface-2 disabled:cursor-not-allowed"
      >
        <RefreshCw
          aria-hidden="true"
          className="size-3.5 group-aria-busy:animate-spin"
        />
      </button>
    </div>
  );
}
