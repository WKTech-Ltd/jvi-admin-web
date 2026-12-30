// Sur le serveur, cette mémoire serait commune à tous les visiteurs.
import 'client-only';
import { useSyncExternalStore } from 'react';
import { ApiError, callApi, type ApiPath, type ApiRequest } from './api';
import type { Session, Tokens } from './api-types';

/** Le jeton d'accès dure 15 minutes : une minute de marge pour les envois. */
const RENEW_AFTER_MS = 14 * 60_000;

/** L'API veut une passkey vérifiée depuis moins de 5 minutes : même marge. */
const IDENTITY_VALID_MS = 4 * 60_000;

/**
 * Un renouvellement modifie cet objet sans le remplacer : une réponse arrivée
 * après la déconnexion ne touche que lui, pas la session suivante.
 */
interface OpenSession extends Session {
  tokensReceivedAt: number;
  renewal: Promise<void> | null;
  /** Dernière vérification de la passkey, celle de la connexion comprise. */
  identityConfirmedAt: number;
}

/**
 * Seul endroit où vivent les jetons : ni stockage du navigateur, ni cookie, ni
 * journal. Recharger la page déconnecte.
 */
let session: OpenSession | null = null;
/** Vrai si la dernière session a pris fin sans que l'admin le demande. */
let ended = false;
const listeners = new Set<() => void>();

/** Seule façon de changer la session : les écrans affichés sont prévenus. */
function change(next: OpenSession | null, hasEnded = false): void {
  session = next;
  ended = hasEnded;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** À appeler avec la réponse de `POST /v1/admin/auth/login/webauthn`. */
export function openSession(opened: Session): void {
  const now = Date.now();
  change({
    ...opened,
    tokensReceivedAt: now,
    renewal: null,
    identityConfirmedAt: now,
  });
}

/** Profil de l'admin connecté, ou `null` sans session. */
export function getAdmin(): Session['admin'] | null {
  return session?.admin ?? null;
}

/** `getAdmin` pour un composant, qui se met à jour quand la session change. */
export function useAdmin(): Session['admin'] | null {
  return useSyncExternalStore(subscribe, getAdmin, () => null);
}

/** Vrai si l'écran de connexion doit expliquer la fin de la session. */
export function useSessionEnded(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ended,
    () => false,
  );
}

/** À appeler quand l'API vient d'accepter la passkey. */
export function markIdentityConfirmed(): void {
  if (session) session.identityConfirmedAt = Date.now();
}

/** Faux s'il faut redemander la passkey avant une action sensible. */
export function isIdentityRecent(): boolean {
  return (
    session !== null &&
    Date.now() - session.identityConfirmedAt < IDENTITY_VALID_MS
  );
}

async function requestTokens(current: OpenSession): Promise<void> {
  try {
    const tokens = await callApi<Tokens>('/v1/admin/auth/refresh', {
      method: 'POST',
      body: { refreshToken: current.refreshToken },
    });
    Object.assign(current, tokens, { tokensReceivedAt: Date.now() });
  } catch (error) {
    // Refusés, ces jetons ne valent plus rien. Sans réponse, on ne sait pas :
    // les garder laisse une chance à la prochaine requête.
    const refused = error instanceof ApiError && error.status === 401;
    if (refused && session === current) change(null, true);
    throw error;
  }
}

/**
 * Un jeton de renouvellement ne sert qu'une fois : le présenter deux fois ferme
 * la session. Les requêtes simultanées attendent donc le même renouvellement.
 */
function renewTokens(current: OpenSession): Promise<void> {
  current.renewal ??= requestTokens(current).finally(() => {
    current.renewal = null;
  });
  return current.renewal;
}

/**
 * `callApi` avec la session : `callWithSession<AccountsPage>('/v1/admin/accounts')`.
 *
 * Le jeton est renouvelé juste avant une requête, jamais par un minuteur : un
 * renouvellement compte comme une activité, et la session d'un poste laissé
 * seul ne se fermerait plus après 8 heures.
 */
export async function callWithSession<T = unknown>(
  path: ApiPath,
  request: Omit<ApiRequest, 'token'> = {},
): Promise<T> {
  // La requête garde la session qui l'a lancée, même si une autre s'ouvre.
  const current = session;
  const send = () =>
    callApi<T>(path, { ...request, token: current?.accessToken });

  if (current && Date.now() - current.tokensReceivedAt >= RENEW_AFTER_MS) {
    await renewTokens(current);
  }
  const token = current?.accessToken;
  try {
    return await send();
  } catch (error) {
    // Ce code vient du contrôle d'accès, avant toute action : relancer ne la
    // fait pas deux fois. Un 401 sans code refuse un mot de passe ou une
    // passkey, renouveler n'y changerait rien.
    const refused =
      error instanceof ApiError && error.code === 'ADMIN_SESSION_REQUIRED';
    if (!refused || !current || session !== current) throw error;
    // Le jeton a pu être renouvelé pendant que ce refus arrivait.
    if (current.accessToken === token) await renewTokens(current);
    return send();
  }
}

/**
 * Ferme la session côté serveur, puis vide la mémoire dans tous les cas : cette
 * fonction n'échoue jamais. Si l'API n'a pas répondu, sa session se fermera
 * seule, et plus personne n'en a les jetons.
 */
export async function logOut(): Promise<void> {
  const current = session;
  if (!current) return;
  try {
    await callWithSession('/v1/admin/auth/logout', { method: 'POST' });
  } catch {
    // Rien à afficher ni à réessayer : les jetons vont disparaître.
  }
  // Sauf si une autre session a été ouverte entre-temps.
  if (!session || session === current) change(null);
}
