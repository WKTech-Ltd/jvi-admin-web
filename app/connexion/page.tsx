import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from './_components/login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-4 py-8">
      <header>
        <h1 className="font-display text-auth-title">Bon retour !</h1>
        <p className="font-display text-help">
          Gestion efficace de l&apos;application mobile{' '}
          <span className="text-primary">Griomino</span>
        </p>
      </header>
      <LoginForm />
      <p className="text-center font-display">
        Vous avez reçu une invitation ?{' '}
        <Link href="/invitation" className="font-bold underline">
          Activer mon compte
        </Link>
      </p>
    </main>
  );
}
