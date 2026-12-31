import { API_URL } from './api-url';

/**
 * Le backend laisse jusqu'à 10 s à l'envoi du courriel d'une invitation : un
 * délai plus court ferait passer une invitation réussie pour un échec.
 */
const TIMEOUT_MS = 20_000;

const UNREACHABLE =
  'Connexion au serveur impossible. Vérifiez votre accès à Internet, puis réessayez.';
const TIMED_OUT =
  "Le serveur met trop de temps à répondre. Vérifiez si l'action a été prise en compte avant de réessayer.";

/**
 * L'API répond en anglais aux erreurs de validation, de débit et de serveur :
 * l'écran affiche donc ces textes. Un 401 a plusieurs causes, que seul `code`
 * distingue : le message les couvre toutes. Ne pas conseiller de recharger la
 * page : les jetons ne vivent qu'en mémoire, la session serait perdue.
 */
const MESSAGES: Partial<Record<number, string>> = {
  400: 'Une information envoyée est manquante ou incorrecte.',
  401: 'Identifiants refusés, ou session terminée.',
  403: 'Vos droits ne permettent pas cette action.',
  404: "Cet élément n'existe pas ou n'existe plus.",
  409: "Cette action n'est pas possible dans l'état actuel des données.",
  429: 'Trop de demandes en peu de temps. Patientez avant de réessayer.',
  500: 'Le serveur a rencontré une erreur. Réessayez plus tard.',
  // Une invitation dont le courriel n'est pas parti est créée malgré le 503.
  503: "Le service est indisponible. Vérifiez si l'action a été prise en compte avant de réessayer.",
};

/** Codes dont la cause diffère de celle, générale, de leur statut. */
const CODE_MESSAGES: Partial<Record<string, string>> = {
  ADMIN_MFA_REQUIRED:
    'Votre passkey doit être vérifiée à nouveau pour cette action. Réessayez.',
};

/**
 * Échec d'un appel. `message` est en français et peut s'afficher tel quel. Rien
 * de la requête n'y figure : l'erreur peut finir en console.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    /** Statut HTTP, ou `null` si aucune réponse n'est arrivée. */
    readonly status: number | null,
    /** Seul champ auquel se fier pour distinguer deux cas d'un même statut. */
    readonly code?: string,
    /** Textes de l'API, parfois en anglais. */
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Une panne de l'hébergeur peut répondre autre chose que le JSON de l'API. */
function toApiError(status: number, body: unknown): ApiError {
  const { code: rawCode, message } = (body ?? {}) as Record<string, unknown>;
  const code = typeof rawCode === 'string' ? rawCode : undefined;
  return new ApiError(
    CODE_MESSAGES[code ?? ''] ??
      MESSAGES[status] ??
      `Une erreur inattendue est survenue (${status}).`,
    status,
    code,
    // Une liste quand la validation refuse plusieurs champs.
    [message].flat().filter((text) => typeof text === 'string'),
  );
}

export type ApiPath = `/v1/${string}`;

export interface ApiRequest {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: object;
  /** Jeton d'accès, envoyé dans un en-tête. Ne jamais le mettre dans l'adresse. */
  token?: string;
  /** Vrai pour un export : la réponse est un fichier, rendu en `Blob`. */
  file?: boolean;
}

/**
 * Seul point d'appel de l'API, avec les types de `api-types.ts`. Tout échec est
 * une `ApiError`. Une fois l'admin connecté, passer par `callWithSession`
 * (`session.ts`), qui fournit le jeton.
 *
 * `T` décrit la réponse attendue, sans la vérifier à l'exécution. Un appel sans
 * réponse a pu aboutir côté serveur : ne pas le relancer automatiquement.
 */
export async function callApi<T = unknown>(
  path: ApiPath,
  { method = 'GET', body, token, file }: ApiRequest = {},
): Promise<T> {
  const request: RequestInit = {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    // Données d'administration : le navigateur n'en garde pas de copie.
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };

  let response: Response;
  let text: string;
  try {
    response = await fetch(API_URL + path, request);
    // `text()` retirerait le BOM, sans lequel Excel abîme les accents.
    if (file && response.ok) return (await response.blob()) as T;
    text = await response.text();
  } catch (error) {
    // Cause non reprise : le navigateur l'écrit déjà en console.
    const timedOut = (error as Error).name === 'TimeoutError';
    throw new ApiError(timedOut ? TIMED_OUT : UNREACHABLE, null);
  }

  const data = parseJson(text);
  if (!response.ok || data === undefined) {
    throw toApiError(response.status, data);
  }
  return data as T;
}
