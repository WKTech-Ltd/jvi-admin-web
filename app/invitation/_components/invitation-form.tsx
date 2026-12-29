'use client';

import { useLayoutEffect, useState } from 'react';
import { AuthPage } from '@/components/auth-page';
import { ErrorMessage } from '@/components/ui/error-message';
import { PASSKEY_UNSUPPORTED, usePasskeySupported } from '@/lib/passkey';
import { CodeStep, type Invitation } from './code-step';
import { DoneStep } from './done-step';
import { PasskeyStep } from './passkey-step';
import { PasswordStep } from './password-step';

type Progress =
  | { step: 'code'; email?: string; notice?: string }
  | { step: 'password' | 'passkey'; invitation: Invitation }
  | { step: 'done' };

const TITLES: Record<Progress['step'], string> = {
  code: 'Activez votre compte',
  password: 'Choisissez votre mot de passe',
  passkey: 'Créez votre passkey',
  done: 'Votre compte est activé',
};

const LOGIN_LINK = {
  question: 'Votre compte est déjà activé ?',
  label: 'Se connecter',
  href: '/connexion',
};

/** Trois étapes : le code reçu par courriel, le mot de passe, la passkey. */
export function InvitationForm() {
  const supported = usePasskeySupported();
  const [progress, setProgress] = useState<Progress>({ step: 'code' });

  // Next.js garde les pages quittées : le code ne doit pas y rester.
  useLayoutEffect(() => () => setProgress({ step: 'code' }), []);

  return (
    <AuthPage
      title={TITLES[progress.step]}
      tagline="Première connexion à votre compte admin"
      link={progress.step === 'done' ? undefined : LOGIN_LINK}
    >
      {supported ? (
        <Step progress={progress} onProgress={setProgress} />
      ) : (
        <ErrorMessage>{PASSKEY_UNSUPPORTED}</ErrorMessage>
      )}
    </AuthPage>
  );
}

function Step({
  progress,
  onProgress,
}: {
  progress: Progress;
  onProgress: (next: Progress) => void;
}) {
  if (progress.step === 'code') {
    return (
      <CodeStep
        email={progress.email}
        notice={progress.notice}
        onAccepted={(invitation) =>
          onProgress({ step: 'password', invitation })
        }
      />
    );
  }

  if (progress.step === 'done') return <DoneStep />;

  const { invitation } = progress;
  const restart = (notice: string) =>
    onProgress({ step: 'code', email: invitation.email, notice });

  if (progress.step === 'password') {
    return (
      <PasswordStep
        invitation={invitation}
        onChosen={() => onProgress({ step: 'passkey', invitation })}
        onRestart={restart}
      />
    );
  }
  return (
    <PasskeyStep
      invitation={invitation}
      onCreated={() => onProgress({ step: 'done' })}
      onRestart={restart}
    />
  );
}
