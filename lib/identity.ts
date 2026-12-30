import 'client-only';
import { useSyncExternalStore } from 'react';
import { ApiError } from './api';
import { isIdentityRecent, markIdentityConfirmed } from './session';

const CANCELLED =
  "Action annulée : votre identité n'a pas été confirmée. Rien n'a été modifié.";

/** Une action attend que l'admin confirme son identité, ou renonce. */
export interface IdentityRequest {
  /** L'action protégée, à l'infinitif : « suspendre le compte d'Awa ». */
  action: string;
  /** L'API a accepté la passkey : l'action part. */
  confirm: () => void;
  cancel: () => void;
}

let pending: IdentityRequest | null = null;
const listeners = new Set<() => void>();

function change(next: IdentityRequest | null): void {
  pending = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** La demande à afficher, ou `null`. Réservé à la fenêtre de confirmation. */
export function useIdentityRequest(): IdentityRequest | null {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
}

/** Sans demande en cours, ne fait rien. */
export function cancelIdentityRequest(): void {
  pending?.cancel();
}

function confirmIdentity(action: string): Promise<void> {
  cancelIdentityRequest();
  return new Promise((resolve, reject) => {
    // Une fenêtre peut prévenir après sa fermeture : ne pas toucher la suivante.
    const close = () => {
      if (pending === request) change(null);
    };
    const request: IdentityRequest = {
      action,
      confirm() {
        markIdentityConfirmed();
        close();
        resolve();
      },
      cancel() {
        close();
        reject(new ApiError(CANCELLED, null, 'IDENTITY_NOT_CONFIRMED'));
      },
    };
    change(request);
  });
}

/**
 * Seule façon de lancer une action sensible (comptes, rôles, approbations,
 * publication de la politique). Redemande la passkey si besoin, puis exécute :
 *
 *     await runSensitive('publier la version 1.1', () =>
 *       callWithSession('/v1/admin/privacy/consent-policy', { … }),
 *     );
 *
 * Tout échec est une `ApiError`, l'annulation aussi : son message s'affiche tel
 * quel. Dans un formulaire, l'appeler depuis `onSubmit` et non `action` : React
 * viderait les champs à la fin, même après une annulation.
 */
export async function runSensitive<T>(
  action: string,
  run: () => Promise<T>,
): Promise<T> {
  if (!isIdentityRecent()) await confirmIdentity(action);
  try {
    return await run();
  } catch (error) {
    // L'API peut juger la passkey trop ancienne avant nous. Elle le dit avant
    // toute action : relancer ne la fait pas deux fois. Un 403 sans ce code
    // refuse le rôle, une passkey n'y changerait rien.
    const outdated =
      error instanceof ApiError && error.code === 'ADMIN_MFA_REQUIRED';
    if (!outdated) throw error;
    await confirmIdentity(action);
    return run();
  }
}
