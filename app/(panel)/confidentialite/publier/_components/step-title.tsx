import type { ReactNode } from 'react';

// Hors du composant : React ne l'appelle qu'à l'affichage du titre.
const focus = (title: HTMLElement | null) => title?.focus();

/**
 * Titre d'une étape. Il reçoit le focus : l'étape suivante remplace la
 * précédente, elle se lit donc depuis le haut, au clavier comme à l'écran.
 */
export function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h1
      ref={focus}
      tabIndex={-1}
      className="scroll-mt-6 text-page-title outline-none"
    >
      {children}
    </h1>
  );
}
