'use client';

import { ApiContent } from '@/components/api-content';
import type { MonitoringStatus } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { PartsTable } from './parts-table';
import { serviceParts } from './service-parts';
import { Summary } from './summary';

export function HealthScreen() {
  const status = useApi<MonitoringStatus>('/v1/admin/monitoring/status');

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-section">État du service</h1>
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
