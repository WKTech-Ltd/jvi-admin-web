// Sur le serveur, cette mémoire serait commune à tous les visiteurs.
import 'client-only';
import { ApiError, callApi, type ApiPath, type ApiRequest } from './api';
import type { Session, Tokens } from './api-types';

/** Le jeton d'accès dure 15 minutes : une minute de marge pour les envois. */
const RENEW_AFTER_MS = 14 * 60_000;

/**
 * Seul endroit où vivent les jetons : ni stockage du navigateur, ni cookie, ni
 * journal. Recharger la page déconnecte.
 */
let session: Session | null = null;
let tokensReceivedAt = 0;
let renewal: Promise<void> | null = null;

/** À appeler avec la réponse de `POST /v1/admin/auth/login/webauthn`. */
export function openSession(opened: Session): void {
  session = opened;
  tokensReceivedAt = Date.now();
}

/** Profil de l'admin connecté, ou `null` sans session. */
export function getAdmin(): Session['admin'] | null {
  return session?.admin ?? null;
}

async function requestTokens(current: Session): Promise<void> {
  try {
    const tokens = await callApi<Tokens>('/v1/admin/auth/refresh', {
      method: 'POST',
      body: { refreshToken: current.refreshToken },
    });
    openSession({ ...current, ...tokens });
  } catch (error) {
    // Refusés, ces jetons ne valent plus rien. Sans réponse, on ne sait pas :
    // les garder laisse une chance à la prochaine requête.
    if (error instanceof ApiError && error.status === 401) session = null;
    throw error;
  }
}

/**
 * Un jeton de renouvellement ne sert qu'une fois : le présenter deux fois ferme
 * la session. Les requêtes simultanées attendent donc le même renouvellement.
 */
function renewTokens(current: Session): Promise<void> {
  renewal ??= requestTokens(current).finally(() => {
    renewal = null;
  });
  return renewal;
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
  const send = () =>
    callApi<T>(path, { ...request, token: session?.accessToken });

  if (session && Date.now() - tokensReceivedAt >= RENEW_AFTER_MS) {
    await renewTokens(session);
  }
  const token = session?.accessToken;
  try {
    return await send();
  } catch (error) {
    // Ce code vient du contrôle d'accès, avant toute action : relancer ne la
    // fait pas deux fois. Un 401 sans code refuse un mot de passe ou une
    // passkey, renouveler n'y changerait rien.
    const refused =
      error instanceof ApiError && error.code === 'ADMIN_SESSION_REQUIRED';
    if (!refused || !session) throw error;
    // Le jeton a pu être renouvelé pendant que ce refus arrivait.
    if (session.accessToken === token) await renewTokens(session);
    return send();
  }
}
