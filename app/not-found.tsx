import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/states';

export const metadata: Metadata = { title: 'Page introuvable' };

/** Remplace celle de Next.js : en anglais, et la CSP refuse sa balise `style`. */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <EmptyState>
        <h1>Cette page n&apos;existe pas.</h1>
        <ButtonLink href="/">Revenir au panel</ButtonLink>
      </EmptyState>
    </main>
  );
}
