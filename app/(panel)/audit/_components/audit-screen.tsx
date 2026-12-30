'use client';

import { ApiContent } from '@/components/api-content';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { AuditFilters } from './audit-filters';
import { AuditTable } from './audit-table';
import { IntegrityCheck } from './integrity-check';
import { useAuditEvents } from './use-audit-events';

/** Lecture seule : l'API ne permet ni de modifier, ni d'effacer une entrée. */
export function AuditScreen() {
  const { filters, query, show, ...events } = useAuditEvents();

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-section">Historique des actions</h1>
        <p className="text-label text-muted">
          Ce que chaque administrateur a fait ou tenté, sur les 12 derniers
          mois. Les dates du tableau sont à l&apos;heure de cet appareil.
        </p>
      </div>
      <IntegrityCheck />
      <AuditFilters filters={filters} query={query} onSearch={show} />
      <ApiContent result={events}>
        {(data) => (
          <div className="flex flex-col gap-6">
            {data.events.length ? (
              <AuditTable events={data.events} />
            ) : (
              <EmptyState>
                Aucune action ne correspond à ces filtres.
              </EmptyState>
            )}
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onPageChange={(page) => show(filters, page)}
            />
          </div>
        )}
      </ApiContent>
    </div>
  );
}
