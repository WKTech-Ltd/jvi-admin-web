'use client';

import { ErrorState } from '@/components/ui/states';

export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <ErrorState
        message="Une erreur inattendue est survenue."
        onRetry={retry}
      />
    </main>
  );
}
