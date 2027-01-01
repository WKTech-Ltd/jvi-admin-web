'use client';

import { useSearchParams } from 'next/navigation';
import { ApiContent } from '@/components/api-content';
import { RefreshedAt } from '@/components/refreshed-at';
import { EmptyState } from '@/components/ui/states';
import { StatusMessage } from '@/components/ui/status-message';
import type { AiUsageReport } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { FCFA_PER_EURO } from '@/lib/format-number';
import { useApi } from '@/lib/use-api';
import { AverageCosts } from './average-costs';
import { BudgetCard } from './budget-card';
import { LatencyCard } from './latency-card';
import { MonthSelect } from './month-select';
import { availableMonths } from './months';
import { Overruns } from './overruns';
import { services } from './services';
import { ServicesChart } from './services-chart';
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
        <div className="flex flex-col gap-1">
          <h1 className="text-page-title">
            Intelligence artificielle : coûts et rapidité
          </h1>
          <RefreshedAt result={report} />
          <p className="text-label text-muted">
            Les mesures sont gardées 90 jours. Un mois commence et finit à
            minuit, heure UTC. L&apos;API compte en euros : 1 € ={' '}
            {FCFA_PER_EURO.toLocaleString('fr-FR')} FCFA.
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
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <BudgetCard report={data} />
              <AverageCosts report={data} />
            </div>
            <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
              <ServicesChart
                services={services(data.byUsage)}
                suppressed={data.suppressed}
              />
              <div className="flex flex-col gap-4">
                <LatencyCard
                  title="Analyse des récits"
                  latency={data.latency.extraction}
                />
                <LatencyCard
                  title="Restitutions"
                  latency={data.latency.restitution}
                />
              </div>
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
                <ServicesTable
                  services={services(data.byUsage)}
                  suppressed={data.suppressed}
                />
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
