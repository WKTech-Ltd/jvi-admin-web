import type { MetricStatus } from '@/lib/api-types';
import { formatNumber } from '@/lib/format-number';

const HIDDEN = {
  suppressed: { label: 'Masqué', reason: 'Trop peu de personnes concernées' },
  pending: { label: 'En attente', reason: 'Données encore incomplètes' },
};

/** Affiche une métrique sans jamais faire passer une valeur absente pour zéro. */
export function MetricValue({
  status,
  value,
  format = formatNumber,
}: {
  status: MetricStatus;
  value: number | null;
  format?: (value: number) => string;
}) {
  if (status === 'suppressed' || status === 'pending') {
    const { label, reason } = HIDDEN[status];
    return (
      <span title={reason} className="text-muted">
        {label}
        <span className="sr-only"> : {reason}</span>
      </span>
    );
  }
  // Une métrique disponible peut avoir un champ nul, comme un coût inconnu.
  if (value === null) {
    return <span className="text-muted">Non disponible</span>;
  }
  return <>{format(value)}</>;
}
