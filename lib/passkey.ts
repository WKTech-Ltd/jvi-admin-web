import { browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { useSyncExternalStore } from 'react';
import { ApiError } from './api';

export const PASSKEY_UNSUPPORTED =
  "Ce navigateur ne permet pas d'utiliser une passkey, obligatoire ici. Mettez-le à jour ou ouvrez cette page dans un autre navigateur.";

/** L'API limite à 5 essais par minute, et à 5 par compte en 15 minutes. */
const TOO_MANY_ATTEMPTS =
  "Trop d'essais. Patientez 15 minutes avant de réessayer.";
/** Le navigateur ne dit pas lequel de ces cas s'est produit. */
const NOT_CONFIRMED =
  "La passkey n'a pas été confirmée : demande annulée, délai dépassé ou passkey absente de cet appareil. Réessayez.";
const FAILED = "La passkey n'a pas pu être utilisée. Réessayez.";

const neverChanges = () => () => {};

/** Vrai pendant le rendu du serveur, qui ne connaît pas le navigateur. */
export function usePasskeySupported(): boolean {
  return useSyncExternalStore(
    neverChanges,
    browserSupportsWebAuthn,
    () => true,
  );
}

/**
 * Message d'un échec avant l'ouverture de la session, venu de l'API ou du
 * navigateur, dont les textes sont en anglais. `refused` doit rester neutre :
 * l'API ne dit pas ce qu'elle a refusé.
 */
export function describeFailure(
  error: unknown,
  refused: string,
  notConfirmed = NOT_CONFIRMED,
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return refused;
    if (error.status === 429) return TOO_MANY_ATTEMPTS;
    return error.message;
  }
  return (error as Error).name === 'NotAllowedError' ? notConfirmed : FAILED;
}
