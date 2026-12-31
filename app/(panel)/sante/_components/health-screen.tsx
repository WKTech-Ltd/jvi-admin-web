'use client';

import { ApiContent } from '@/components/api-content';
import { Button } from '@/components/ui/button';
import type { MonitoringStatus } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useApi } from '@/lib/use-api';
import { PartsTable } from './parts-table';
import { serviceParts } from './service-parts';
import { Summary } from './summary';

/** Jamais de minuteur : l'API note chaque lecture dans l'historique. */
export function HealthScreen() {
  const status = useApi<MonitoringStatus>('/v1/admin/monitoring/status');
  const { receivedAt, loading, reload } = status;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-section">État du service</h1>
          <p className="text-label text-muted">
            Cette page ne s&apos;actualise pas seule : chaque lecture est notée
            dans le journal d&apos;audit.
          </p>
        </div>
        {receivedAt && (
          <div className="flex flex-wrap items-center gap-4 text-label">
            <p>Dernière lecture : {formatDateTime(receivedAt)}</p>
            <Button
              variant="secondary"
              size="sm"
              pending={loading}
              onClick={reload}
            >
              Actualiser
            </Button>
          </div>
        )}
      </div>
      <ApiContent result={status}>
        {(data) => {
          const parts = serviceParts(data);
          return (
            <div className="flex flex-col gap-6">
              <Summary parts={parts} />
              <PartsTable parts={parts} />
            </div>
          );
        }}
      </ApiContent>
    </div>
  );
}
