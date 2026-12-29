'use client';

import { useLayoutEffect, useState } from 'react';
import { AuthPage } from '@/components/auth-page';
import { ErrorMessage } from '@/components/ui/error-message';
import { PASSKEY_UNSUPPORTED, usePasskeySupported } from '@/lib/passkey';
import { CodeStep, type Invitation } from './code-step';

interface Progress {
  invitation?: Invitation;
}

const TITLE = 'Activez votre compte';

export function InvitationForm() {
  const supported = usePasskeySupported();
  const [{ invitation }, setProgress] = useState<Progress>({});

  // Next.js garde les pages quittées : le code ne doit pas y rester.
  useLayoutEffect(() => () => setProgress({}), []);

  return (
    <AuthPage
      title={TITLE}
      tagline="Première connexion à votre compte admin"
      link={{
        question: 'Votre compte est déjà activé ?',
        label: 'Se connecter',
        href: '/connexion',
      }}
    >
      {!supported ? (
        <ErrorMessage>{PASSKEY_UNSUPPORTED}</ErrorMessage>
      ) : invitation ? (
        <p>Code accepté.</p>
      ) : (
        <CodeStep onAccepted={(invitation) => setProgress({ invitation })} />
      )}
    </AuthPage>
  );
}
