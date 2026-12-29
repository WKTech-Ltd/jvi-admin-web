import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthCover } from '@/components/auth-cover';
import { LoginForm } from './_components/login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <div className="flex flex-1">
      <main className="flex flex-1 flex-col justify-center px-4 py-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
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
        </div>
      </main>
      <AuthCover />
    </div>
  );
}
