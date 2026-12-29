'use client';

import { useLayoutEffect, useState } from 'react';
import { ErrorMessage } from '@/components/ui/error-message';
import { PASSKEY_UNSUPPORTED, usePasskeySupported } from '@/lib/passkey';
import { useSessionEnded } from '@/lib/session';
import { PasskeyStep } from './passkey-step';
import { PasswordStep, type StartedLogin } from './password-step';

const SESSION_ENDED =
  'Votre session est terminée : elle a expiré ou a été fermée. Reconnectez-vous pour continuer.';

interface Progress {
  login?: StartedLogin;
  /** Pourquoi l'admin est revenu à la première étape. */
  notice?: string;
}

/** Deux étapes : le mot de passe, puis la passkey. */
export function LoginForm() {
  const supported = usePasskeySupported();
  const sessionEnded = useSessionEnded();
  const [{ login, notice }, setProgress] = useState<Progress>({});

  // Next.js garde les pages quittées : au retour, tout reprend à l'étape 1.
  useLayoutEffect(() => () => setProgress({}), []);

  if (!supported) return <ErrorMessage>{PASSKEY_UNSUPPORTED}</ErrorMessage>;
  if (login) {
    return (
      <PasskeyStep
        login={login}
        onRestart={(notice) => setProgress({ notice })}
      />
    );
  }
  return (
    <PasswordStep
      notice={notice ?? (sessionEnded ? SESSION_ENDED : undefined)}
      onAccepted={(login) => setProgress({ login })}
    />
  );
}
