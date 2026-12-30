import { ConfirmModal } from '@/components/ui/confirm-modal';
import type { Account } from '@/lib/api-types';
import { resendInvitation } from './account-actions';
import { type ActionModalProps, useAccountAction } from './use-account-action';

export function ResendModal({
  account,
  onClose,
  onSettled,
}: ActionModalProps & { account: Account }) {
  const { pending, error, launch } = useAccountAction(onSettled);
  return (
    <ConfirmModal
      title="Renvoyer l'invitation ?"
      description={`Un nouveau code partira à ${account.email}, pour le compte « ${account.name} ». Le précédent ne marchera plus.`}
      confirmLabel="Renvoyer"
      pending={pending}
      error={error}
      onConfirm={() => launch(resendInvitation(account))}
      onClose={onClose}
    />
  );
}
