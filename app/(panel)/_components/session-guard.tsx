'use client';

import { useRouter } from 'next/navigation';
import { Fragment, type ReactNode, useEffect } from 'react';
import { LoadingState } from '@/components/ui/states';
import { getAdmin, useAdmin } from '@/lib/session';
import { IdentityCheck } from './identity-check';

/**
 * Sans session, retire la page et envoie à la connexion. Retirer, et non
 * masquer : Next.js garde les pages quittées, avec les données affichées.
 *
 * C'est l'API qui protège les données : ne rien écrire de secret dans une page,
 * son code reste lisible sans session.
 */
export function SessionGuard({ children }: { children: ReactNode }) {
  const admin = useAdmin();
  const router = useRouter();

  useEffect(() => {
    // `admin` peut dater d'avant la connexion quand Next.js réaffiche une page
    // gardée : relire la session, sinon l'admin serait renvoyé aussitôt.
    if (!getAdmin()) router.replace('/connexion');
  }, [admin, router]);

  if (!admin) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center">
        <LoadingState />
      </main>
    );
  }
  // La clé donne des pages neuves si un autre admin se connecte.
  return (
    <Fragment key={admin.id}>
      {children}
      <IdentityCheck />
    </Fragment>
  );
}
