'use client';

import { ErrorMessage } from '@/components/ui/error-message';
import { useSessionEnded } from '@/lib/session';

export default function LoginPage() {
  const sessionEnded = useSessionEnded();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="font-display text-auth-title">Connexion</h1>
      {sessionEnded && (
        <ErrorMessage>
          Votre session est terminée : elle a expiré ou a été fermée.
          Reconnectez-vous pour continuer.
        </ErrorMessage>
      )}
      <p>Cet écran est en cours de construction.</p>
    </main>
  );
}
