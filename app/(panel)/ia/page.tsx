import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@/components/ui/states';
import { AiUsageScreen } from './_components/ai-usage-screen';

export const metadata: Metadata = { title: 'Métriques IA' };

export default function AiUsagePage() {
  // L'écran lit le mois dans l'adresse, inconnue quand la page est préparée.
  return (
    <Suspense fallback={<LoadingState />}>
      <AiUsageScreen />
    </Suspense>
  );
}
