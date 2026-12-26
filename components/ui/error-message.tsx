import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Échec d'une action, dans un formulaire ou une modale. Pour un seul champ,
 * utiliser sa prop `error` ; pour des données non chargées, `ErrorState`.
 */
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-2 rounded-sm border border-danger px-4 py-3 text-label text-danger-text"
    >
      <CircleAlert className="size-4 shrink-0" />
      {children}
    </p>
  );
}
