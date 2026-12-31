import { RoleBadge } from '@/components/role-badge';
import { Button } from '@/components/ui/button';
import { Table } from '@/components/ui/table';
import type { Account, PendingAction } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useAdmin } from '@/lib/session';
import { type ApprovalRequest, describeRequest } from './approval-requests';
import type { DecisionType } from './decision-modal';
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
  onDecide,
}: {
  actions: PendingAction[];
  accounts: Account[];
  onDecide: (type: DecisionType, request: ApprovalRequest) => void;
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
            {request.authorId === admin?.id ? (
              <span className="text-muted">
                En attente d&apos;un autre gestionnaire d&apos;accès
              </span>
            ) : (
              <DecisionButtons
                subject={`${request.label}, ${request.target.name}`}
                onDecide={(type) => onDecide(type, request)}
              />
            )}
          </td>
        </tr>
      ))}
    </Table>
  );
}

function DecisionButtons({
  subject,
  onDecide,
}: {
  subject: string;
  onDecide: (type: DecisionType) => void;
}) {
  return (
    <div className="flex gap-2 whitespace-nowrap">
      <Button
        size="sm"
        aria-label={`Approuver : ${subject}`}
        onClick={() => onDecide('approve')}
      >
        Approuver
      </Button>
      <Button
        variant="danger"
        size="sm"
        aria-label={`Rejeter : ${subject}`}
        onClick={() => onDecide('reject')}
      >
        Rejeter
      </Button>
    </div>
  );
}
