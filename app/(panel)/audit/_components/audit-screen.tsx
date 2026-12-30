'use client';

import { useState } from 'react';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { AuditEventsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { AuditTable } from './audit-table';

const PAGE_SIZE = 20;

/** Lecture seule : l'API ne permet ni de modifier, ni d'effacer une entrée. */
export function AuditScreen() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<AuditEventsPage>(
    `/v1/admin/audit/events?page=${page}&limit=${PAGE_SIZE}`,
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-section">Historique des actions</h1>
        <p className="text-label text-muted">
          Ce que chaque administrateur a fait ou tenté, sur les 12 derniers
          mois.
        </p>
      </div>
      {data ? (
        <div aria-busy={loading} className="flex flex-col gap-6">
          {data.events.length ? (
            <AuditTable events={data.events} />
          ) : (
            <EmptyState>Aucune action à afficher.</EmptyState>
          )}
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={setPage}
          />
        </div>
      ) : error && !loading ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <LoadingState />
      )}
    </div>
  );
}
