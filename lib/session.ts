// Sur le serveur, cette mémoire serait commune à tous les visiteurs.
import 'client-only';
import { ApiError, callApi, type ApiPath, type ApiRequest } from './api';
import type { Session, Tokens } from './api-types';

/** Le jeton d'accès dure 15 minutes : une minute de marge pour les envois. */
const RENEW_AFTER_MS = 14 * 60_000;

/**
 * Un renouvellement modifie cet objet sans le remplacer : une réponse arrivée
 * après la déconnexion ne touche que lui, pas la session suivante.
 */
interface OpenSession extends Session {
  tokensReceivedAt: number;
  renewal: Promise<void> | null;
}

/**
 * Seul endroit où vivent les jetons : ni stockage du navigateur, ni cookie, ni
 * journal. Recharger la page déconnecte.
 */
let session: OpenSession | null = null;

/** À appeler avec la réponse de `POST /v1/admin/auth/login/webauthn`. */
export function openSession(opened: Session): void {
  session = { ...opened, tokensReceivedAt: Date.now(), renewal: null };
}

/** Profil de l'admin connecté, ou `null` sans session. */
export function getAdmin(): Session['admin'] | null {
  return session?.admin ?? null;
}

/** Vide la mémoire, sauf si une autre session a été ouverte entre-temps. */
function forget(closed: OpenSession): void {
  if (session === closed) session = null;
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
    if (error instanceof ApiError && error.status === 401) forget(current);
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
  forget(current);
}
