'use client';

import { useLayoutEffect, useState } from 'react';
import { useSessionEnded } from '@/lib/session';
import { PasskeyStep } from './passkey-step';
import { PasswordStep, type StartedLogin } from './password-step';

const SESSION_ENDED =
  'Votre session est terminée : elle a expiré ou a été fermée. Reconnectez-vous pour continuer.';

/** Deux étapes : le mot de passe, puis la passkey. */
export function LoginForm() {
  const sessionEnded = useSessionEnded();
  const [login, setLogin] = useState<StartedLogin | null>(null);

  // Next.js garde les pages quittées : au retour, tout reprend à l'étape 1.
  useLayoutEffect(() => () => setLogin(null), []);

  if (login) {
    return <PasskeyStep login={login} onRestart={() => setLogin(null)} />;
  }
  return (
    <PasswordStep
      notice={sessionEnded ? SESSION_ENDED : undefined}
      onAccepted={setLogin}
    />
  );
}
