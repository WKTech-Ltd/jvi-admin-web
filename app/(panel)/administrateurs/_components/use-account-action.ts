import { useState } from 'react';
import type { ApiError } from '@/lib/api';
import type { AccountChange, Decision } from '@/lib/api-types';
import { runSensitive } from '@/lib/identity';
import { callWithSession } from '@/lib/session';
import type { AccountAction } from './account-actions';

const REQUESTED =
  "Demande enregistrée : un autre gestionnaire d'accès doit l'approuver.";

/** Résultat à afficher au-dessus de la liste, une fois la modale fermée. */
export interface Notice {
  /** `waiting` : rien n'a changé, un autre admin doit d'abord approuver. */
  kind: 'done' | 'waiting' | 'failed';
  text: string;
}

/** Ce que l'écran passe à chacune de ses modales. */
export interface ActionModalProps {
  onClose: () => void;
  /**
   * L'API a répondu : la liste est à relire. Sans `notice`, l'action a échoué
   * et la modale reste ouverte pour dire pourquoi.
   */
  onSettled: (notice?: Notice) => void;
}

export function useAccountAction(onSettled: ActionModalProps['onSettled']) {
  const [state, setState] = useState<{ pending?: boolean; error?: string }>({});

  async function launch(action: AccountAction): Promise<void> {
    setState({ pending: true });
    try {
      const change = await runSensitive(action.purpose, () =>
        callWithSession<AccountChange | Decision>(action.path, action.request),
      );
      onSettled(
        change.status === 'approval_required'
          ? {
              kind: 'waiting',
              text: `${REQUESTED} ${action.unchanged ?? ''}`,
            }
          : { kind: 'done', text: action.done },
      );
    } catch (failure) {
      const { status, code, message } = failure as ApiError;
      if (status === 503 && action.unsent) {
        onSettled({ kind: 'failed', text: action.unsent });
        return;
      }
      setState({ error: action.errors?.[status ?? 0] ?? message });
      // Rien n'est parti : la liste n'a pas pu changer.
      if (code !== 'IDENTITY_NOT_CONFIRMED') onSettled();
    }
  }

  return { ...state, launch, reset: () => setState({}) };
}
