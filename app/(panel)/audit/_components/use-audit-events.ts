import { useSearchParams } from 'next/navigation';
import type { AuditEventsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

/** Les noms de l'API, repris tels quels dans l'adresse de la page. */
const FILTERS = ['actorAdminId', 'action', 'from', 'to'] as const;

export type AuditFilters = Partial<Record<(typeof FILTERS)[number], string>>;

/** Sans les filtres vides, ni la première page. */
function toQuery(filters: AuditFilters, page: number): string {
  const query = new URLSearchParams();
  for (const name of FILTERS) {
    const value = filters[name];
    if (value) query.set(name, value);
  }
  if (page > 1) query.set('page', String(page));
  return query.toString();
}

/**
 * L'historique que décrit l'adresse de la page : ses filtres et son numéro de
 * page. Le bouton Précédent du navigateur revient à la recherche d'avant.
 */
export function useAuditEvents() {
  const params = useSearchParams();
  const filters: AuditFilters = Object.fromEntries(
    FILTERS.map((name) => [name, params.get(name) ?? '']),
  );
  const query = toQuery(filters, Number(params.get('page')) || 1);
  const events = useApi<AuditEventsPage>(
    `/v1/admin/audit/events?limit=${PAGE_SIZE}${query && `&${query}`}`,
  );

  const show = (filters: AuditFilters, page = 1) => {
    const next = toQuery(filters, page);
    // Même recherche : l'adresse ne change pas, mais il a pu s'en passer depuis.
    if (next === query) return events.reload();
    window.history.pushState(
      null,
      '',
      next ? `?${next}` : window.location.pathname,
    );
  };

  return { ...events, filters, query, show };
}
