import { startAuthentication } from '@simplewebauthn/browser';
import { usePathname } from 'next/navigation';
import { startTransition, useActionState, useEffect } from 'react';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ApiError } from '@/lib/api';
import type { PasskeyRequest } from '@/lib/api-types';
import {
  cancelIdentityRequest,
  type IdentityRequest,
  useIdentityRequest,
} from '@/lib/identity';
import { describeFailure } from '@/lib/passkey';
import { callWithSession } from '@/lib/session';

const REFUSED =
  'La passkey a été refusée ou a trop attendu. Réessayez avec celle de votre compte.';

/** Ici, l'API limite les essais à la minute, pas sur 15 comme à la connexion. */
function describe(error: unknown): string {
  return error instanceof ApiError && error.status === 429
    ? error.message
    : describeFailure(error, REFUSED);
}

interface State {
  /** Demande déjà reçue de l'API et pas encore utilisée. */
  passkey?: PasskeyRequest;
  error?: string;
}

/**
 * La fenêtre de la passkey s'ouvre sur un clic, jamais seule : Safari peut
 * refuser une demande que l'admin n'a pas déclenchée.
 */
function IdentityModal({ action, confirm, cancel }: IdentityRequest) {
  const [{ error }, verify, pending] = useActionState(
    async ({ passkey }: State): Promise<State> => {
      try {
        passkey ??= await callWithSession<PasskeyRequest>(
          '/v1/admin/auth/reauthentication/options',
          { method: 'POST' },
        );
      } catch (error) {
        return { error: describe(error) };
      }

      let credential;
      try {
        credential = await startAuthentication({
          optionsJSON: passkey.options,
        });
      } catch (error) {
        // La demande n'a pas servi : la garder évite un essai de plus à l'API.
        return { passkey, error: describe(error) };
      }

      try {
        await callWithSession('/v1/admin/auth/reauthentication/verify', {
          method: 'POST',
          body: { challengeId: passkey.challengeId, credential },
        });
        confirm();
        return {};
      } catch (error) {
        return { error: describe(error) };
      }
    },
    {},
  );

  return (
    <ConfirmModal
      title="Confirmez votre identité"
      description={`Pour ${action}, utilisez votre passkey (empreinte, visage ou code de votre appareil).`}
      confirmLabel="Utiliser ma passkey"
      pending={pending}
      error={error}
      onConfirm={() => startTransition(verify)}
      onClose={cancel}
    />
  );
}

/** Affiche la fenêtre quand `runSensitive` a besoin d'une confirmation. */
export function IdentityCheck() {
  const request = useIdentityRequest();
  const pathname = usePathname();

  // Page quittée ou session finie : l'action n'est plus sous les yeux de
  // l'admin, il ne doit pas la confirmer.
  useEffect(() => cancelIdentityRequest, [pathname]);

  return request && <IdentityModal {...request} />;
}
