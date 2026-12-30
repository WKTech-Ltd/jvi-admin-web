import { CircleCheck, Clock } from 'lucide-react';
import type { ReactNode } from 'react';

const TONES = {
  success: { Icon: CircleCheck, className: 'border-success text-success' },
  waiting: { Icon: Clock, className: 'border-lavender text-lavender' },
};

/**
 * Résultat d'une action, au-dessus de l'écran. À placer dans une zone
 * `role="status"` toujours présente : ajoutée après coup, elle n'est pas lue.
 */
export function StatusMessage({
  tone = 'success',
  children,
}: {
  /** `waiting` : la demande est prise en compte, rien n'a encore changé. */
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const { Icon, className } = TONES[tone];
  return (
    <p
      className={`flex items-center gap-2 rounded-sm border px-4 py-3 text-label ${className}`}
    >
      <Icon className="size-4 shrink-0" />
      {children}
    </p>
  );
}
