import { ConfirmModal } from '@/components/ui/confirm-modal';
import { useAdmin } from '@/lib/session';
import { approve, type ApprovalRequest, reject } from './approval-requests';
import { type ActionModalProps, useAccountAction } from './use-account-action';

export type DecisionType = 'approve' | 'reject';

const OWN_ACCOUNT = 'Attention, ce compte est le vôtre.';
const REJECTED =
  "Rien ne changera. Un rejet est définitif : il faudrait refaire la demande pour l'approuver.";

/** Approuver ou rejeter la demande d'un autre gestionnaire d'accès. */
export function DecisionModal({
  type,
  request,
  onClose,
  onSettled,
}: ActionModalProps & { type: DecisionType; request: ApprovalRequest }) {
  const admin = useAdmin();
  const { pending, error, launch } = useAccountAction(onSettled);
  const { target, author, effect, change } = request;
  const subject = `« ${author} » demande à ${change.purpose}.`;
  const shared = { pending, error, onClose };

  if (type === 'reject') {
    return (
      <ConfirmModal
        {...shared}
        title="Rejeter cette demande ?"
        description={`${subject} ${REJECTED}`}
        confirmLabel="Rejeter"
        variant="danger"
        onConfirm={() => launch(reject(request))}
      />
    );
  }
  const consequences =
    target.id === admin?.id ? `${OWN_ACCOUNT} ${effect}` : effect;
  return (
    <ConfirmModal
      {...shared}
      title="Approuver cette demande ?"
      description={`${subject} ${consequences}`}
      confirmLabel="Approuver"
      onConfirm={() => launch(approve(request))}
    />
  );
}
