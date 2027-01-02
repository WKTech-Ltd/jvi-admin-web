import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@/components/ui/states';
import { RetentionSection } from './_components/retention-section';
import { UsageSection } from './_components/usage-section';

export const metadata: Metadata = { title: 'Usage et fidélité' };

export default function UsagePage() {
  return (
    <div className="flex flex-col gap-10 p-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-page-title">Usage de l&apos;application</h1>
        {/* La période est dans l'adresse, inconnue quand la page est préparée. */}
        <Suspense fallback={<LoadingState />}>
          <UsageSection />
        </Suspense>
      </div>
      <RetentionSection />
    </div>
  );
}
