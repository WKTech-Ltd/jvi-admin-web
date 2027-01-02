import { Equal, TrendingDown, TrendingUp } from 'lucide-react';
import { formatChange } from '@/lib/format-number';
import type { Granularity } from './usage-filters';

const BEFORE: Record<Granularity, string> = {
  day: 'par rapport à la veille',
  week: "par rapport à la semaine d'avant",
};

/**
 * L'écart entre deux périodes. Rien si l'une est masquée ou en attente, ou si
 * l'on part de zéro : aucun pourcentage n'aurait de sens.
 */
export function Trend({
  value,
  previous,
  granularity,
}: {
  value: number | null;
  previous: number | null | undefined;
  granularity: Granularity;
}) {
  // Hauteur réservée : au survol, le graphique ne doit pas bouger.
  if (value === null || !previous) return <p className="h-6" />;
  const change = value / previous - 1;
  const [Icon, color] =
    change > 0
      ? [TrendingUp, 'bg-success text-black']
      : change < 0
        ? [TrendingDown, 'bg-danger text-white']
        : [Equal, 'bg-surface-3 text-white'];
  return (
    <p className="flex h-6 items-center gap-2 text-help">
      <span
        className={`flex h-6 items-center gap-1 rounded-sm px-2 font-semibold ${color}`}
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {formatChange(change)}
      </span>{' '}
      <span className="truncate text-muted">{BEFORE[granularity]}</span>
    </p>
  );
}
