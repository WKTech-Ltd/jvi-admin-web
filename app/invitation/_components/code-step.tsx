import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { TextField } from '@/components/ui/field';
import { ApiError, callApi } from '@/lib/api';
import { describeFailure } from '@/lib/passkey';
import { useClearedForm } from '@/lib/use-cleared-form';

/** Le code reste en mémoire : ne jamais le mettre dans une adresse. */
export interface Invitation {
  email: string;
  code: string;
  /** Mot de passe choisi lors d'une visite précédente, ou premier admin. */
  hasPassword: boolean;
}

/** L'API répond la même chose dans tous ces cas. */
export const CODE_REFUSED =
  "Adresse ou code refusé : un code dure 30 minutes et ne sert qu'une fois. Demandez-en un nouveau, ou connectez-vous si votre compte est déjà activé.";

interface State {
  email?: string;
  error?: string;
}

export function CodeStep({
  email,
  notice,
  onAccepted,
}: {
  email?: string;
  /** Pourquoi l'admin est revenu ici, tant qu'il n'a rien envoyé. */
  notice?: string;
  onAccepted: (invitation: Invitation) => void;
}) {
  const form = useClearedForm();
  const [state, submit, pending] = useActionState(
    async (_previous: State, fields: FormData): Promise<State> => {
      const email = String(fields.get('email'));
      // Copié depuis le courriel, le code arrive souvent avec des espaces.
      const code = String(fields.get('code')).trim();
      let hasPassword = true;
      try {
        // Seule route qui vérifie le code sans rien changer au compte : mieux
        // vaut un refus ici qu'après le choix du mot de passe.
        await callApi('/v1/admin/auth/enrollment/options', {
          method: 'POST',
          body: { email, bootstrapToken: code },
        });
      } catch (error) {
        // Le code est bon : il reste seulement à choisir le mot de passe.
        const accepted =
          error instanceof ApiError && error.code === 'ADMIN_PASSWORD_REQUIRED';
        if (!accepted) {
          return { email, error: describeFailure(error, CODE_REFUSED) };
        }
        hasPassword = false;
      }
      onAccepted({ email, code, hasPassword });
      return {};
    },
    { email },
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
      <TextField
        variant="auth"
        label="Code"
        help="Copiez-le depuis l'e-mail d'invitation. Il est valable 30 minutes."
        name="code"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Collez le code reçu"
        maxLength={128}
        required
      />
      <Button type="submit" size="xl" pending={pending}>
        Valider
      </Button>
    </form>
  );
}
