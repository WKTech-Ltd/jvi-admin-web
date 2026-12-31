'use client';

import { ApiContent } from '@/components/api-content';
import type { AiUsageReport } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { BudgetCard } from './budget-card';
import { Overruns } from './overruns';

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
            </div>
          </div>
        )}
      </ApiContent>
    </div>
  );
}
