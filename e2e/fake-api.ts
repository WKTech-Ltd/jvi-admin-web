import type { BrowserContext } from '@playwright/test';
import type { AdminRole, PasskeyRequest, Session } from '@/lib/api-types';
import { ME, READS } from './data';

/** `.invalid` ne mène nulle part : aucun test ne peut toucher un vrai serveur. */
export const API_URL = 'http://api.invalid';

interface Reply {
  status: number;
  body: object;
}

/**
 * Répond à la place de l'API, dans le navigateur : la CSP s'applique quand même.
 * Une route se nomme par sa méthode et son chemin : `GET /v1/admin/accounts`.
 */
export async function startFakeApi(context: BrowserContext) {
  const replies = new Map<string, Reply>();
  /** Les écritures reçues, dans l'ordre. */
  const writes: { route: string; body: unknown }[] = [];
  /** Les appels sans réponse prévue : le test échoue à la fin. */
  const unexpected: string[] = [];
  let passkeyId = '';

  const reply = (route: string, body: object = {}, status = 200) => {
    replies.set(route, { status, body });
  };

  /** La passkey du compte : l'API n'en accepte pas d'autre. */
  const setPasskey = (id: string) => {
    passkeyId = id;
    const request: PasskeyRequest = {
      challengeId: 'demande',
      options: {
        challenge: 'AAAA',
        rpId: 'localhost',
        allowCredentials: [{ id, type: 'public-key' }],
        userVerification: 'required',
      },
    };
    reply('POST /v1/admin/auth/login/password', request);
    reply('POST /v1/admin/auth/reauthentication/options', request);
  };

  const setRole = (role: AdminRole) => {
    const session: Session = {
      accessToken: 'acces',
      refreshToken: 'renouvellement',
      admin: { ...ME, role },
    };
    reply('POST /v1/admin/auth/login/webauthn', session);
  };

  reply('POST /v1/admin/auth/reauthentication/verify', {
    reauthenticated: true,
    expiresInSeconds: 300,
  });
  reply('POST /v1/admin/auth/logout');
  setRole('access_manager');
  for (const [path, body] of Object.entries(READS)) reply(`GET ${path}`, body);

  await context.route(`${API_URL}/**`, (intercepted) => {
    const request = intercepted.request();
    const route = `${request.method()} ${new URL(request.url()).pathname}`;
    const body: unknown = request.postDataJSON();
    if (request.method() !== 'GET') writes.push({ route, body });

    const found = replies.get(route);
    if (!found) {
      unexpected.push(route);
      return intercepted.abort();
    }
    // La signature n'est pas vérifiée, mais une autre passkey est refusée.
    const { credential } = (body ?? {}) as { credential?: { id: string } };
    if (credential && route.endsWith('/enrollment/verify')) {
      setPasskey(credential.id);
    } else if (credential && credential.id !== passkeyId) {
      return intercepted.fulfill({ status: 401, json: {} });
    }
    return intercepted.fulfill({ status: found.status, json: found.body });
  });

  return { reply, setPasskey, setRole, writes, unexpected };
}

export type FakeApi = Awaited<ReturnType<typeof startFakeApi>>;
