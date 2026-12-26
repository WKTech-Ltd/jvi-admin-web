import { API_URL } from './api-url';

/**
 * Le backend laisse jusqu'à 10 s à l'envoi du courriel d'une invitation : un
 * délai plus court ferait passer une invitation réussie pour un échec.
 */
const TIMEOUT_MS = 20_000;

/** Refus de l'API. Sans la requête ni la réponse : il peut finir en console. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`L'API a répondu ${status}${code ? ` (${code})` : ''}.`);
    this.name = 'ApiError';
  }
}

/**
 * Seul point d'appel de l'API : `callApi<Reponse>('/v1/admin/…', { token })`.
 *
 * `T` décrit la réponse attendue, sans la vérifier à l'exécution. Passé le
 * délai, l'appel échoue avec une erreur `TimeoutError` ; une action a pu
 * aboutir malgré tout côté serveur, ne pas la relancer automatiquement.
 */
export async function callApi<T = unknown>(
  path: `/v1/${string}`,
  {
    method = 'GET',
    body,
    token,
  }: {
    method?: 'GET' | 'POST' | 'PATCH';
    body?: object;
    /** Jeton d'accès, envoyé dans un en-tête. Ne jamais le mettre dans `path`. */
    token?: string;
  } = {},
): Promise<T> {
  const response = await fetch(API_URL + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    // Données d'administration : le navigateur n'en garde pas de copie.
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    // Une panne du serveur ou de l'hébergeur peut répondre autre chose que du JSON.
    const error = await response.json().catch(() => null);
    throw new ApiError(response.status, error?.code);
  }
  return response.json();
}
