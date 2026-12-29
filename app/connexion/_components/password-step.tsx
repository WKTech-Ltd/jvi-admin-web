import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { PasswordField, TextField } from '@/components/ui/field';
import { callApi } from '@/lib/api';
import type { PasskeyRequest } from '@/lib/api-types';
import { describeFailure } from '@/lib/passkey';
import { useClearedForm } from '@/lib/use-cleared-form';

/** Le même pour toutes les causes : ne pas révéler quels comptes existent. */
const REFUSED =
  'Connexion refusée. Vérifiez votre adresse et votre mot de passe.';

/** Mot de passe accepté : il reste à confirmer avec la passkey. */
export interface StartedLogin extends PasskeyRequest {
  email: string;
}

interface State {
  email?: string;
  error?: string;
}

/**
 * Le mot de passe ne va jamais dans l'état : il reste dans le champ, que React
 * vide après chaque envoi et retire une fois l'étape passée.
 */
export function PasswordStep({
  notice,
  onAccepted,
}: {
  /** Pourquoi l'admin se retrouve ici, tant qu'il n'a rien envoyé. */
  notice?: string;
  onAccepted: (login: StartedLogin) => void;
}) {
  const form = useClearedForm();
  const [state, submit, pending] = useActionState(
    async (_previous: State, fields: FormData): Promise<State> => {
      const email = String(fields.get('email'));
      try {
        const request = await callApi<PasskeyRequest>(
          '/v1/admin/auth/login/password',
          { method: 'POST', body: { email, password: fields.get('password') } },
        );
        onAccepted({ ...request, email });
        return {};
      } catch (error) {
        return { email, error: describeFailure(error, REFUSED) };
      }
    },
    {},
  );
  const message = state.error ?? notice;

  return (
    <form ref={form} action={submit} className="flex flex-col gap-6">
      {message && <ErrorMessage>{message}</ErrorMessage>}
      <TextField
        variant="auth"
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="username"
        placeholder="Entrez votre adresse e-mail"
        defaultValue={state.email}
        maxLength={254}
        required
        autoFocus
      />
      <PasswordField
        variant="auth"
        label="Mot de passe"
        name="password"
        autoComplete="current-password"
        placeholder="Saisissez votre mot de passe"
        minLength={12}
        maxLength={128}
        required
      />
      <Button type="submit" size="xl" pending={pending}>
        Se connecter
      </Button>
    </form>
  );
}
