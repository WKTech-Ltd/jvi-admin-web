'use client';

import { ApiContent } from '@/components/api-content';
import { ExportButton } from '@/components/export-button';
import type { UsageReport } from '@/lib/api-types';
import { formatDays } from '@/lib/format-date';
import { useApi } from '@/lib/use-api';
import { UsageChart } from './usage-chart';
import { UsageDefinitions } from './usage-definitions';
import { toQuery, type UsageFilters, useUsageFilters } from './usage-filters';
import { UsageForm } from './usage-form';
import { USAGE_METRICS } from './usage-metrics';
import { UsageTable } from './usage-table';

/** Aucun total : l'API n'en donne pas, il trahirait les valeurs masquées. */
export function UsageSection() {
  const { filters, query } = useUsageFilters();
  const report = useApi<UsageReport>(`/v1/admin/privacy/usage?${query}`);

  const show = (filters: UsageFilters) => {
    const next = toQuery(filters);
    // Même période : l'adresse ne change pas, mais les chiffres ont pu changer.
    if (next === query) return report.reload();
    window.history.pushState(null, '', `?${next}`);
  };

  return (
    <section aria-labelledby="usage" className="flex flex-col gap-4 text-label">
      <h2 id="usage" className="text-setting">
        Usage
      </h2>
      <UsageForm filters={filters} query={query} onShow={show} />
      <ApiContent result={report}>
        {({ definition, periods }) => {
          const first = periods[0].periodStart;
          const last = periods[periods.length - 1].periodEnd;
          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-muted">
                  Période affichée : {formatDays(first, last)}, heure UTC.
                </p>
                <ExportButton
                  path={`/v1/admin/privacy/usage/export?${toQuery({
                    granularity: definition.granularity,
                    from: first,
                    to: last,
                  })}`}
                  fileName={`usage-${first}-${last}.csv`}
                >
                  Exporter l&apos;usage (CSV)
                </ExportButton>
              </div>
              {/* Par jour, il y a jusqu'à 91 colonnes : une ligne par graphique. */}
              <div
                className={`grid gap-4 ${definition.granularity === 'week' ? 'lg:grid-cols-3' : ''}`}
              >
                {USAGE_METRICS.map((metric) => (
                  <UsageChart
                    key={metric.title}
                    metric={metric}
                    periods={periods}
                  />
                ))}
              </div>
              <p className="flex items-center gap-2 text-muted">
                <span className="size-3 shrink-0 rounded-sm bg-surface-3" />
                Zone grise : valeur masquée ou en attente, et non zéro.
              </p>
              <UsageTable periods={periods} />
              <UsageDefinitions definition={definition} />
            </div>
          );
        }}
      </ApiContent>
    </section>
  );
}
