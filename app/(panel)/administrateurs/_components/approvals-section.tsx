import { ApiContent } from '@/components/api-content';
import { EmptyState } from '@/components/ui/states';
import type { ApprovalRequest } from './approval-requests';
import { ApprovalsTable } from './approvals-table';
import type { DecisionType } from './decision-modal';
import type { useApprovals } from './use-approvals';

export function ApprovalsSection({
  id,
  approvals: { requests, accounts },
  onDecide,
}: {
  /** Pour y mener depuis le haut de l'écran. */
  id: string;
  approvals: ReturnType<typeof useApprovals>;
  onDecide: (type: DecisionType, request: ApprovalRequest) => void;
}) {
  const titleId = `${id}-titre`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="flex scroll-m-6 flex-col gap-4"
    >
      <h2 id={titleId} className="text-section">
        Demandes à approuver
      </h2>
      <ApiContent result={requests}>
        {({ actions }) =>
          actions.length === 0 ? (
            <EmptyState>Aucune demande en attente.</EmptyState>
          ) : (
            // Sans les noms, impossible de savoir ce qu'on approuve.
            <ApiContent result={accounts}>
              {(known) => (
                <ApprovalsTable
                  actions={actions}
                  accounts={known.accounts}
                  onDecide={onDecide}
                />
              )}
            </ApiContent>
          )
        }
      </ApiContent>
    </section>
  );
}
