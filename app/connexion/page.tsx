import type { Metadata } from 'next';
import { AuthPage } from '@/components/auth-page';
import { LoginForm } from './_components/login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <AuthPage
      title="Bon retour !"
      tagline="Gestion efficace de l'application mobile"
      link={{
        question: 'Vous avez reçu une invitation ?',
        label: 'Activer mon compte',
        href: '/invitation',
      }}
    >
      <LoginForm />
    </AuthPage>
  );
}
