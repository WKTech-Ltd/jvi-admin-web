import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Résultat d'une action, au-dessus de l'écran. À placer dans une zone
 * `role="status"` toujours présente : ajoutée après coup, elle n'est pas lue.
 */
export function StatusMessage({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 rounded-sm border border-success px-4 py-3 text-label text-success">
      <CircleCheck className="size-4 shrink-0" />
      {children}
    </p>
  );
}
