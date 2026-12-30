import { type FormEvent, useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { PasswordField } from '@/components/ui/field';
import { ApiError, callApi } from '@/lib/api';
import { describeFailure } from '@/lib/passkey';
import { useClearedForm } from '@/lib/use-cleared-form';
import type { Invitation } from './code-step';

/** L'API répond la même chose pour un code expiré et pour le premier admin. */
const PASSWORD_REFUSED =
  'Mot de passe non enregistré : le code a expiré, ou vous êtes le premier admin et votre mot de passe ne se change pas ici. Dans ce cas, validez à nouveau le code, puis gardez votre mot de passe.';

export function PasswordStep({
  invitation,
  onChosen,
  onBack,
  onRestart,
}: {
  invitation: Invitation;
  onChosen: () => void;
  /** Le compte a déjà un mot de passe : retour au choix de le garder. */
  onBack?: () => void;
  /** Retour à la saisie du code, avec la raison. */
  onRestart: (notice: string) => void;
}) {
  const form = useClearedForm();
  const [mismatch, setMismatch] = useState(false);
  const [error, submit, pending] = useActionState(
    async (_previous: string | null, fields: FormData) => {
      try {
        await callApi('/v1/admin/auth/invitation/password', {
          method: 'POST',
          body: {
            email: invitation.email,
            invitationToken: invitation.code,
            password: fields.get('password'),
          },
        });
        onChosen();
        return null;
      } catch (error) {
        const message = describeFailure(error, PASSWORD_REFUSED);
        if (error instanceof ApiError && error.status === 401) {
          onRestart(message);
        }
        return message;
      }
    },
    null,
  );

  /** Avant l'envoi : React viderait les deux champs après. */
  function checkConfirmation(event: FormEvent<HTMLFormElement>) {
    const fields = new FormData(event.currentTarget);
    const differs = fields.get('password') !== fields.get('confirmation');
    setMismatch(differs);
    if (differs) event.preventDefault();
  }

  return (
    <form
      ref={form}
      action={submit}
      onSubmit={checkConfirmation}
      className="flex flex-col gap-6"
    >
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Pour qu'un gestionnaire enregistre le mot de passe avec l'adresse. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={invitation.email}
        readOnly
        hidden
      />
      <PasswordField
        variant="auth"
        label="Mot de passe"
        help="De 12 à 128 caractères."
        name="password"
        autoComplete="new-password"
        placeholder="Choisissez un mot de passe"
        minLength={12}
        maxLength={128}
        required
        autoFocus
      />
      <PasswordField
        variant="auth"
        label="Confirmation du mot de passe"
        error={mismatch ? 'Les deux mots de passe sont différents.' : undefined}
        name="confirmation"
        autoComplete="new-password"
        placeholder="Saisissez-le une seconde fois"
        maxLength={128}
        required
      />
      <Button type="submit" size="xl" pending={pending}>
        Continuer
      </Button>
      {onBack && (
        <Button variant="ghost" disabled={pending} onClick={onBack}>
          Garder mon mot de passe actuel
        </Button>
      )}
    </form>
  );
}
