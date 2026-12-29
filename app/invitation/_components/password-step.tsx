import { type FormEvent, useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ErrorMessage } from '@/components/ui/error-message';
import { PasswordField } from '@/components/ui/field';
import { ApiError, callApi } from '@/lib/api';
import { describeFailure } from '@/lib/passkey';
import { useClearedForm } from '@/lib/use-cleared-form';
import type { Invitation } from './code-step';

/**
 * Le tout premier admin, créé sans invitation, a déjà son mot de passe : l'API
 * refuse alors d'en enregistrer un, comme pour un code expiré.
 */
const PASSWORD_REFUSED =
  "Mot de passe non enregistré : le code a expiré, ou ce compte a déjà un mot de passe. S'il en a un, validez à nouveau le code, puis passez l'étape du mot de passe.";

const SKIP_WARNING =
  'Ce compte a déjà un mot de passe. Passez cette étape seulement si vous vous en souvenez : une fois la passkey créée, un mot de passe oublié ne peut pas être réinitialisé. En cas de doute, annulez et choisissez-en un nouveau : il remplacera le précédent.';

export function PasswordStep({
  invitation,
  onChosen,
  onRestart,
}: {
  invitation: Invitation;
  /** Mot de passe enregistré, à l'instant ou lors d'une visite précédente. */
  onChosen: () => void;
  /** Retour à la saisie du code, avec la raison. */
  onRestart: (notice: string) => void;
}) {
  const form = useClearedForm();
  const [mismatch, setMismatch] = useState(false);
  const [skipping, setSkipping] = useState(false);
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
    <>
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
          error={
            mismatch ? 'Les deux mots de passe sont différents.' : undefined
          }
          name="confirmation"
          autoComplete="new-password"
          placeholder="Saisissez-le une seconde fois"
          maxLength={128}
          required
        />
        <Button type="submit" size="xl" pending={pending}>
          Continuer
        </Button>
        {invitation.hasPassword && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => setSkipping(true)}
          >
            J&apos;ai déjà choisi mon mot de passe
          </Button>
        )}
      </form>
      {skipping && (
        <ConfirmModal
          variant="danger"
          title="Vous souvenez-vous de votre mot de passe ?"
          description={SKIP_WARNING}
          confirmLabel="Passer cette étape"
          onConfirm={onChosen}
          onClose={() => setSkipping(false)}
        />
      )}
    </>
  );
}
