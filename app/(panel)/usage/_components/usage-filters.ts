import { useSearchParams } from 'next/navigation';

const DAY_MS = 24 * 60 * 60 * 1000;

/** `MAX_USAGE_WEEKS` du backend. */
const MAX_WEEKS = { week: 53, day: 13 };

export type Granularity = keyof typeof MAX_WEEKS;

export interface UsageFilters {
  granularity: Granularity;
  /** `AAAA-MM-JJ`, ou vide pour le choix de l'API. */
  from: string;
  to: string;
}

/** Numéro de la semaine, du lundi au dimanche : le 1/1/1970 était un jeudi. */
const weekOf = (day: string) => Math.floor((Date.parse(day) / DAY_MS + 3) / 7);

/** Ce que l'API refuserait, dit avant de l'appeler. */
export function periodError(
  { granularity, from, to }: UsageFilters,
  today = new Date().toISOString().slice(0, 10),
): string | undefined {
  // Sans début, l'API prend 12 semaines : toujours accepté.
  if (!from) return undefined;
  const end = to || today;
  if (from > end) return 'Le début doit précéder la fin.';
  const weeks = weekOf(end) - weekOf(from) + 1;
  const maximum = MAX_WEEKS[granularity];
  if (weeks <= maximum) return undefined;
  const view = granularity === 'day' ? 'par jour' : 'par semaine';
  return `Période de ${weeks} semaines : la vue ${view} en montre ${maximum} au plus.`;
}

/** Les filtres, dans l'adresse de la page et dans celle de l'API. */
export function toQuery({ granularity, from, to }: UsageFilters): string {
  return new URLSearchParams({
    granularity,
    ...(from && { from }),
    ...(to && { to }),
  }).toString();
}

export function useUsageFilters() {
  const params = useSearchParams();
  const filters: UsageFilters = {
    granularity: params.get('granularity') === 'day' ? 'day' : 'week',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };
  return { filters, query: toQuery(filters) };
}
