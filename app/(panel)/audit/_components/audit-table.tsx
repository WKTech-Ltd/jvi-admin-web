import { Badge } from '@/components/ui/badge';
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

/** En rouge si l'action n'a pas eu lieu, pour la repérer dans la liste. */
function Outcome({ action, outcome }: AuditEvent) {
  if (outcome === 'success') return 'Réussie';
  return (
    <Badge tone="danger">
      {/* Le seul échec qui ne soit pas un refus : une panne de courriel. */}
      {action === 'account.invite.email' ? 'Échouée' : 'Refusée'}
    </Badge>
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
            <Outcome {...event} />
          </td>
          <td className="w-3/20">{formatDateTime(event.createdAt)}</td>
        </tr>
      ))}
    </Table>
  ));
}
