import { startAuthentication } from '@simplewebauthn/browser';
import { useRouter } from 'next/navigation';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { callApi } from '@/lib/api';
import type { Session } from '@/lib/api-types';
import { HOME_PATHS } from '@/lib/home-paths';
import { openSession } from '@/lib/session';
import type { StartedLogin } from './password-step';

/**
 * La fenêtre de la passkey s'ouvre sur un clic, jamais seule : Safari peut
 * refuser une demande que l'admin n'a pas déclenchée.
 */
export function PasskeyStep({
  login,
  onRestart,
}: {
  login: StartedLogin;
  onRestart: () => void;
}) {
  const router = useRouter();
  const [error, confirm, pending] = useActionState(async () => {
    try {
      const credential = await startAuthentication({
        optionsJSON: login.options,
      });
      const session = await callApi<Session>('/v1/admin/auth/login/webauthn', {
        method: 'POST',
        body: {
          email: login.email,
          challengeId: login.challengeId,
          credential,
        },
      });
      openSession(session);
      router.replace(HOME_PATHS[session.admin.role]);
      return null;
    } catch (error) {
      return (error as Error).message;
    }
  }, null);

  return (
    <form action={confirm} className="flex flex-col gap-6">
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <p id="consigne-passkey">
        Mot de passe accepté. Confirmez maintenant votre identité avec votre
        passkey : empreinte, visage ou code de votre appareil.
      </p>
      <Button
        type="submit"
        size="xl"
        pending={pending}
        aria-describedby="consigne-passkey"
        autoFocus
      >
        Utiliser ma passkey
      </Button>
      <Button variant="ghost" disabled={pending} onClick={onRestart}>
        Utiliser un autre compte
      </Button>
    </form>
  );
}
