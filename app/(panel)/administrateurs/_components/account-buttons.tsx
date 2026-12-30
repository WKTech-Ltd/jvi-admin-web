import { SquarePen, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Account } from '@/lib/api-types';

/** Celles qu'il suffit de confirmer, sans rien choisir. */
export type ConfirmedActionType = 'suspend' | 'reactivate' | 'resend';
export type AccountActionType = 'role' | ConfirmedActionType;

/** Les actions que l'API accepte pour ce compte, d'après son statut. */
export function AccountButtons({
  account: { name, status, mfaEnabled },
  disabled,
  onAction,
}: {
  account: Account;
  disabled: boolean;
  onAction: (type: AccountActionType) => void;
}) {
  // Sans passkey, le compte n'a jamais servi : seul un nouveau code l'ouvrira.
  const neverActivated = status !== 'active' && !mfaEnabled;
  const suspended = status === 'suspended';
  return (
    <div className="flex gap-2 whitespace-nowrap">
      {!neverActivated && (
        <Button
          size="sm"
          disabled={disabled}
          aria-label={`Modifier : ${name}`}
          onClick={() => onAction('role')}
        >
          <SquarePen />
          Modifier
        </Button>
      )}
      {neverActivated && (
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          aria-label={`Renvoyer l'invitation : ${name}`}
          onClick={() => onAction('resend')}
        >
          Renvoyer l&apos;invitation
        </Button>
      )}
      {/* Un seul emplacement : après l'action, le focus reste sur le bouton. */}
      {suspended ? (
        !neverActivated && (
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-label={`Réactiver : ${name}`}
            onClick={() => onAction('reactivate')}
          >
            Réactiver
          </Button>
        )
      ) : (
        <Button
          variant="danger"
          size="sm"
          disabled={disabled}
          aria-label={`Suspendre : ${name}`}
          onClick={() => onAction('suspend')}
        >
          <UserX />
          Suspendre
        </Button>
      )}
    </div>
  );
}
