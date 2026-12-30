import { type FormEvent, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Modal } from '@/components/ui/modal';
import type { Account } from '@/lib/api-types';
import {
  changeRole,
  MAY_NEED_APPROVAL,
  NEEDS_APPROVAL,
} from './account-actions';
import { RoleSelect } from './role-select';
import { type ActionModalProps, useAccountAction } from './use-account-action';

/** Seul le rôle se modifie : l'API ne change ni le nom ni l'adresse. */
export function RoleModal({
  account,
  onClose,
  onSettled,
}: ActionModalProps & { account: Account }) {
  const formId = useId();
  const [role, setRole] = useState(account.role);
  const { pending, error, launch } = useAccountAction(onSettled);

  // `onSubmit` et non `action` : voir `runSensitive`.
  function submit(event: FormEvent) {
    event.preventDefault();
    launch(changeRole(account, role));
  }

  return (
    <Modal
      title="Modifier le rôle"
      description={`Pour le compte « ${account.name} ». Ses sessions se fermeront : il faudra se reconnecter.`}
      busy={pending}
      onClose={onClose}
      actions={
        <>
          <Button
            variant="ghost"
            size="lg"
            disabled={pending}
            onClick={onClose}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            size="lg"
            pending={pending}
            disabled={role === account.role}
          >
            Modifier
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4">
        <RoleSelect value={role} onChange={setRole} />
        {account.role === 'access_manager' ? (
          <p className="text-label">{NEEDS_APPROVAL}</p>
        ) : (
          role === 'access_manager' && (
            <p className="text-label">{MAY_NEED_APPROVAL}</p>
          )
        )}
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </form>
    </Modal>
  );
}
