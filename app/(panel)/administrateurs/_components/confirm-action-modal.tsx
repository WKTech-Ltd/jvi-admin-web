import { ConfirmModal } from '@/components/ui/confirm-modal';
import type { Account } from '@/lib/api-types';
import {
  type AccountAction,
  NEEDS_APPROVAL,
  reactivate,
  resendInvitation,
  suspend,
} from './account-actions';
import type { ConfirmedActionType } from './account-buttons';
import { type ActionModalProps, useAccountAction } from './use-account-action';

interface Confirmation {
  title: string;
  /** Les conséquences pour la personne. */
  description: (account: Account) => string;
  confirmLabel: string;
  variant?: 'danger';
  action: (account: Account) => AccountAction;
}

const CONFIRMATIONS: Record<ConfirmedActionType, Confirmation> = {
  resend: {
    title: "Renvoyer l'invitation ?",
    description: ({ name, email }) =>
      `Un nouveau code partira à ${email}, pour le compte « ${name} ». Le précédent ne marchera plus.`,
    confirmLabel: 'Renvoyer',
    action: resendInvitation,
  },
  suspend: {
    title: 'Suspendre ce compte ?',
    description: ({ name, status }) =>
      status === 'invited'
        ? `L'invitation de « ${name} » ne permettra plus d'ouvrir le compte. Vous pourrez en renvoyer une.`
        : `Les sessions de « ${name} » se fermeront et la connexion lui sera refusée. Vous pourrez réactiver le compte.`,
    confirmLabel: 'Suspendre',
    variant: 'danger',
    action: suspend,
  },
  reactivate: {
    title: 'Réactiver ce compte ?',
    description: ({ name }) =>
      `« ${name} » pourra de nouveau se connecter, avec le même mot de passe et la même passkey.`,
    confirmLabel: 'Réactiver',
    action: reactivate,
  },
};

/** Une action qui ne demande rien d'autre que d'être confirmée. */
export function ConfirmActionModal({
  type,
  account,
  onClose,
  onSettled,
}: ActionModalProps & {
  type: ConfirmedActionType;
  account: Account;
}) {
  const { pending, error, launch } = useAccountAction(onSettled);
  const { description, action, ...texts } = CONFIRMATIONS[type];
  // Un nouveau code ne change aucun droit : l'API l'envoie sans accord.
  const needsApproval = account.role === 'access_manager' && type !== 'resend';
  return (
    <ConfirmModal
      {...texts}
      description={
        needsApproval
          ? `${NEEDS_APPROVAL} ${description(account)}`
          : description(account)
      }
      pending={pending}
      error={error}
      onConfirm={() => launch(action(account))}
      onClose={onClose}
    />
  );
}
