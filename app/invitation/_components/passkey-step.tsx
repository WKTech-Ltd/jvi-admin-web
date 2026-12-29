import { startRegistration } from '@simplewebauthn/browser';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { ApiError, callApi } from '@/lib/api';
import type { PasskeyCreation } from '@/lib/api-types';
import { describeFailure } from '@/lib/passkey';
import { CODE_REFUSED, type Invitation } from './code-step';

const NOT_CREATED =
  "La passkey n'a pas été créée : demande annulée ou délai dépassé. Réessayez.";
const PASSKEY_REFUSED =
  "La passkey n'a pas été acceptée. Réessayez pour en créer une autre.";

interface State {
  /** Demande déjà reçue de l'API et pas encore utilisée. */
  creation?: PasskeyCreation;
  error?: string;
}

export function PasskeyStep({
  invitation: { email, code },
  onCreated,
  onRestart,
}: {
  invitation: Invitation;
  onCreated: () => void;
  /** Retour à la saisie du code, avec la raison. */
  onRestart: (notice: string) => void;
}) {
  const [{ error }, create, pending] = useActionState(
    async ({ creation }: State): Promise<State> => {
      const account = { email, bootstrapToken: code };
      try {
        creation ??= await callApi<PasskeyCreation>(
          '/v1/admin/auth/enrollment/options',
          { method: 'POST', body: account },
        );
      } catch (error) {
        const message = describeFailure(error, CODE_REFUSED);
        if (error instanceof ApiError && error.status === 401) {
          onRestart(message);
        }
        return { error: message };
      }

      let credential;
      try {
        credential = await startRegistration({ optionsJSON: creation.options });
      } catch (error) {
        // La demande n'a pas servi : la garder évite un essai de plus à l'API.
        return {
          creation,
          error: describeFailure(error, PASSKEY_REFUSED, NOT_CREATED),
        };
      }

      try {
        await callApi('/v1/admin/auth/enrollment/verify', {
          method: 'POST',
          body: { ...account, challengeId: creation.challengeId, credential },
        });
        onCreated();
        return {};
      } catch (error) {
        // Sans réponse, la passkey a pu être enregistrée. Redemander d'abord une
        // création le dira : la remplacer sur l'appareil bloquerait le compte.
        return { error: describeFailure(error, PASSKEY_REFUSED) };
      }
    },
    {},
  );

  return (
    <form action={create} className="flex flex-col gap-6">
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div id="consigne-passkey" className="flex flex-col gap-3">
        <p>
          La passkey confirme votre identité à chaque connexion, avec
          l&apos;empreinte, le visage ou le code de votre appareil.
        </p>
        <p className="font-bold">
          Vous n&apos;en aurez qu&apos;une : elle ne pourra être ni remplacée ni
          récupérée. Enregistrez-la là où vous ne la perdrez pas, par exemple
          dans votre gestionnaire de mots de passe.
        </p>
      </div>
      <Button
        type="submit"
        size="xl"
        pending={pending}
        aria-describedby="consigne-passkey"
        autoFocus
      >
        Créer ma passkey
      </Button>
    </form>
  );
}
