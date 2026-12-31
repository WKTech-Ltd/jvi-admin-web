import type { MetricStatus, UsageReport } from '@/lib/api-types';

export type UsagePeriod = UsageReport['periods'][number];

export interface UsageMetric {
  title: string;
  read: (period: UsagePeriod) => { status: MetricStatus; value: number | null };
}

/** Dans l'ordre des graphiques et des colonnes du tableau. */
export const USAGE_METRICS: UsageMetric[] = [
  {
    title: 'Récits écrits',
    read: ({ activity: { status, entries } }) => ({ status, value: entries }),
  },
  {
    title: 'Utilisateurs actifs',
    read: ({ activity: { status, activeUsers } }) => ({
      status,
      value: activeUsers,
    }),
  },
  {
    title: 'Restitutions générées',
    read: ({ stories: { status, count } }) => ({ status, value: count }),
  },
];
