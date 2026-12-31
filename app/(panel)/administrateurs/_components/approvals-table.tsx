import { RoleBadge } from '@/components/role-badge';
import { Table } from '@/components/ui/table';
import type { Account, PendingAction } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useAdmin } from '@/lib/session';
import { describeRequest } from './approval-requests';
import { StatusBadge } from './status-badge';

const COLUMNS = [
  'Demande',
  'Compte visé',
  'Rôle ou statut',
  'Demandée par',
  'Décision',
];

export function ApprovalsTable({
  actions,
  accounts,
}: {
  actions: PendingAction[];
  accounts: Account[];
}) {
  const admin = useAdmin();
  const requests = actions.map((action) => describeRequest(action, accounts));
  return (
    <Table caption="Demandes à approuver" hideCaption columns={COLUMNS}>
      {requests.map((request) => (
        <tr key={request.id}>
          <td className="whitespace-nowrap">{request.label}</td>
          <td className="min-w-44 wrap-anywhere">
            {request.target.name}
            {request.target.id === admin?.id && ' (vous)'}
            <span className="block text-help text-muted">
              {request.target.email}
            </span>
          </td>
          <td className="whitespace-nowrap">
            {request.role && <RoleBadge role={request.role} />}
            {request.status && <StatusBadge status={request.status} />}
          </td>
          <td>
            {request.author}
            <span className="block text-help whitespace-nowrap text-muted">
              {formatDateTime(request.createdAt)}
            </span>
          </td>
          <td>
            {/* L'API refuse à chacun de décider de sa propre demande. */}
            {request.authorId === admin?.id && (
              <span className="text-muted">
                En attente d&apos;un autre gestionnaire d&apos;accès
              </span>
            )}
          </td>
        </tr>
      ))}
    </Table>
  );
}
