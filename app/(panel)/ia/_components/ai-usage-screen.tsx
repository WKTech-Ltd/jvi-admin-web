'use client';

import { useSearchParams } from 'next/navigation';
import { ApiContent } from '@/components/api-content';
import { EmptyState } from '@/components/ui/states';
import { StatusMessage } from '@/components/ui/status-message';
import type { AiUsageReport } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useApi } from '@/lib/use-api';
import { AverageCosts } from './average-costs';
import { BudgetCard } from './budget-card';
import { LatencyCard } from './latency-card';
import { MonthSelect } from './month-select';
import { availableMonths } from './months';
import { Overruns } from './overruns';
import { ServicesTable } from './services-table';
import { UsagesTable } from './usages-table';

/** Le mois choisi est dans l'adresse ; un mois que l'API refuserait, ignoré. */
export function AiUsageScreen() {
  const requested = useSearchParams().get('month');
  const months = availableMonths();
  const { value: month } =
    months.find(({ value }) => value === requested) ?? months[0];
  const report = useApi<AiUsageReport>(`/v1/admin/ai-usage?month=${month}`);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-section">Coût et rapidité de l&apos;IA</h1>
          <p className="text-label text-muted">
            Les mesures sont gardées 90 jours. Un mois commence et finit à
            minuit, heure UTC.
          </p>
        </div>
        <div className="w-72">
          <MonthSelect
            months={months}
            value={month}
            onChange={(month) =>
              window.history.pushState(null, '', `?month=${month}`)
            }
          />
        </div>
      </div>
      <ApiContent result={report}>
        {(data) => (
          <div className="flex flex-col gap-8">
            <Overruns report={data} />
            {data.partiallyPurged && (
              <StatusMessage tone="warning">
                Mois en partie effacé : les chiffres partent du{' '}
                {formatDateTime(data.dataFrom)}, sans total ni comparaison au
                budget.
              </StatusMessage>
            )}
            <div className="grid gap-4 lg:grid-cols-3">
              <BudgetCard report={data} />
              <LatencyCard
                title="Analyse des récits"
                latency={data.latency.extraction}
              />
              <LatencyCard
                title="Restitutions"
                latency={data.latency.restitution}
              />
            </div>
            {data.suppressed && (
              <p className="text-label text-muted">
                « Masqué » : certains chiffres concernent trop peu de personnes.
                Aucun coût n&apos;est alors détaillé, car une soustraction
                redonnerait les chiffres masqués. Le total, le budget et les
                temps restent affichés.
              </p>
            )}
            {data.byUsage.length ? (
              <>
                <AverageCosts report={data} />
                <ServicesTable report={data} />
                <UsagesTable report={data} />
              </>
            ) : (
              <EmptyState>Aucun appel à l&apos;IA sur ce mois.</EmptyState>
            )}
          </div>
        )}
      </ApiContent>
    </div>
  );
}
