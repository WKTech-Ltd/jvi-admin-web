import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@/components/ui/states';
import { AuditScreen } from './_components/audit-screen';

export const metadata: Metadata = { title: "Journal d'audit" };

export default function AuditPage() {
  // L'écran lit ses filtres dans l'adresse, inconnue quand la page est préparée.
  return (
    <Suspense fallback={<LoadingState />}>
      <AuditScreen />
    </Suspense>
  );
}
