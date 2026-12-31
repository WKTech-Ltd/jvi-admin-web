'use client';

import { ApiContent } from '@/components/api-content';
import { EmptyState } from '@/components/ui/states';
import type { AiUsageReport } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { AverageCosts } from './average-costs';
import { BudgetCard } from './budget-card';
import { LatencyCard } from './latency-card';
import { Overruns } from './overruns';
import { ServicesTable } from './services-table';

export function AiUsageScreen() {
  const report = useApi<AiUsageReport>('/v1/admin/ai-usage');

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-section">Coût et rapidité de l&apos;IA</h1>
        <p className="text-label text-muted">
          Les mesures sont gardées 90 jours. Un mois commence et finit à minuit,
          heure UTC.
        </p>
      </div>
      <ApiContent result={report}>
        {(data) => (
          <div className="flex flex-col gap-8">
            <Overruns report={data} />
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
