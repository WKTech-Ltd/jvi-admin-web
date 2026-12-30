import { Table } from '@/components/ui/table';
import type { AuditEvent } from '@/lib/api-types';
import { formatDateTime, formatMonth } from '@/lib/format-date';
import { actionLabel, targetLabel } from './audit-labels';

const COLUMNS = ['Auteur', 'Action', 'Objet', 'Résultat', 'Date'];

/** Un tableau par mois. Les largeurs fixes les alignent entre eux. */
export function AuditTable({ events }: { events: AuditEvent[] }) {
  const months = Map.groupBy(events, ({ createdAt }) => formatMonth(createdAt));
  return [...months].map(([month, events]) => (
    <Table key={month} caption={month} columns={COLUMNS}>
      {events.map((event) => (
        <tr key={event.id}>
          <td className="w-1/5 wrap-anywhere">
            {event.actorName ?? 'Non identifié'}
          </td>
          <td className="w-3/10">{actionLabel(event.action)}</td>
          <td className="w-1/5 wrap-anywhere">{targetLabel(event)}</td>
          <td className="w-3/20">
            {event.outcome === 'success' ? 'Réussie' : 'Refusée'}
          </td>
          <td className="w-3/20">{formatDateTime(event.createdAt)}</td>
        </tr>
      ))}
    </Table>
  ));
}
