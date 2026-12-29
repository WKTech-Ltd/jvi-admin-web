import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

/** L'API n'ouvre pas de session ici : il reste à se connecter. */
export function DoneStep() {
  const router = useRouter();
  return (
    <>
      <p id="compte-active">
        Votre passkey est enregistrée. Connectez-vous avec votre mot de passe et
        cette passkey.
      </p>
      <Button
        size="xl"
        aria-describedby="compte-active"
        autoFocus
        // Remplacer, pour que « Précédent » ne ramène pas à un code déjà utilisé.
        onClick={() => router.replace('/connexion')}
      >
        Se connecter
      </Button>
    </>
  );
}
