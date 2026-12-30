import { Table } from '@/components/ui/table';
import type { AuditEvent } from '@/lib/api-types';
import { formatDateTime, formatMonth } from '@/lib/format-date';
import { actionLabel, targetLabel, valueLabel } from './audit-labels';

const COLUMNS = ['Auteur', 'Action', 'Objet', 'Résultat', 'Date'];

/** Le rôle, le statut ou la version : avant et après, ou seulement après. */
function Change({ outcome, previousValue, newValue }: AuditEvent) {
  if (!newValue) return null;
  return (
    <span className="block text-help text-muted">
      {previousValue ? (
        <>
          {valueLabel(previousValue)} <span aria-hidden="true">→</span>
          <span className="sr-only">devient</span>{' '}
        </>
      ) : (
        // Refusée, l'action n'a rien changé : c'est ce qui était voulu.
        outcome === 'failure' && 'Demandé : '
      )}
      {valueLabel(newValue)}
    </span>
  );
}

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
          <td className="w-3/10">
            {actionLabel(event.action)}
            <Change {...event} />
          </td>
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
