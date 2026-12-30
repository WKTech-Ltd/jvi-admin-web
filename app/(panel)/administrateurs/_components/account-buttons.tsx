import { Button } from '@/components/ui/button';
import type { Account } from '@/lib/api-types';

export type AccountActionType = 'resend';

/** Les actions que l'API accepte pour ce compte, d'après son statut. */
export function AccountButtons({
  account: { name, status, mfaEnabled },
  onAction,
}: {
  account: Account;
  onAction: (type: AccountActionType) => void;
}) {
  // Sans passkey, le compte n'a jamais servi : seul un nouveau code l'ouvrira.
  const neverActivated = status !== 'active' && !mfaEnabled;
  return (
    <div className="flex gap-2 whitespace-nowrap">
      {neverActivated && (
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Renvoyer l'invitation de ${name}`}
          onClick={() => onAction('resend')}
        >
          Renvoyer l&apos;invitation
        </Button>
      )}
    </div>
  );
}
