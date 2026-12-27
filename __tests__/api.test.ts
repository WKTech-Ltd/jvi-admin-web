// @vitest-environment node
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { inspect } from 'node:util';
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';

// Un vrai serveur HTTP : on vérifie ce qui part sur le réseau.
let server: Server;
let api: typeof import('@/lib/api');
let received: { request: IncomingMessage; body: string };
let reply: { status: number; body: string } | 'muet' | 'coupe';

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received = { request, body };
    if (reply === 'muet') return;
    if (reply === 'coupe') return void request.socket.destroy();
    response.writeHead(reply.status).end(reply.body);
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  vi.stubEnv('NEXT_PUBLIC_API_URL', `http://localhost:${port}`);
  api = await import('@/lib/api');
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(() => {
  vi.unstubAllEnvs();
  server.closeAllConnections();
  server.close();
});

test('une lecture envoie le jeton dans l’en-tête, jamais dans l’adresse', async () => {
  reply = { status: 200, body: '{"total":3}' };
  const result = await api.callApi<{ total: number }>(
    '/v1/admin/accounts?page=2',
    { token: 'jeton-secret' },
  );
  expect(result.total).toBe(3);
  expect(received.request.method).toBe('GET');
  expect(received.request.url).toBe('/v1/admin/accounts?page=2');
  expect(received.request.headers.authorization).toBe('Bearer jeton-secret');
  expect(received.body).toBe('');
});

test('une action envoie son corps en JSON, sans en-tête de jeton inutile', async () => {
  reply = { status: 200, body: '{}' };
  const body = { email: 'a@exemple.fr', password: 'mot de passe é' };
  await api.callApi('/v1/admin/auth/login/password', { method: 'POST', body });
  expect(received.request.method).toBe('POST');
  expect(received.request.headers['content-type']).toBe('application/json');
  expect(received.request.headers.authorization).toBeUndefined();
  expect(JSON.parse(received.body)).toEqual(body);
});

/** L’erreur levée par l’appel, qui doit échouer. */
async function failure(...args: Parameters<typeof api.callApi>) {
  const error = await api.callApi(...args).then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof api.ApiError)) throw new Error('ApiError attendue');
  return error;
}

test('un refus donne le statut, le code et le texte de l’API', async () => {
  reply = {
    status: 409,
    body: '{"statusCode":409,"code":"CONSENT_POLICY_VERSION_CONFLICT","message":"La version 2.0 vient d’être publiée"}',
  };
  expect(await failure('/v1/admin/privacy/consent-policy')).toMatchObject({
    status: 409,
    code: 'CONSENT_POLICY_VERSION_CONFLICT',
    details: ['La version 2.0 vient d’être publiée'],
  });
});

test('une validation refusée garde toute la liste des champs', async () => {
  const message = ['email must be an email', 'name should not be empty'];
  reply = { status: 400, body: JSON.stringify({ statusCode: 400, message }) };
  const error = await failure('/v1/admin/accounts/invitations');
  expect(error.details).toEqual(message);
  expect(error.code).toBeUndefined();
});

test.each([400, 401, 403, 404, 409, 429, 500, 503])(
  'le statut %i a son propre message, pas celui de l’API',
  async (status) => {
    reply = { status, body: '{"message":"English text"}' };
    const { message } = await failure('/v1/admin/accounts');
    expect(message).not.toMatch(/English|inattendue/);
  },
);

test('un 401 n’est pas présenté comme une simple fin de session', async () => {
  reply = { status: 401, body: '{}' };
  const { message } = await failure('/v1/admin/auth/password');
  expect(message).toBe('Identifiants refusés, ou session terminée.');
});

test('une panne qui ne répond pas en JSON garde son statut', async () => {
  reply = { status: 502, body: '<html>Bad Gateway</html>' };
  expect(await failure('/v1/admin/accounts')).toMatchObject({
    status: 502,
    message: 'Une erreur inattendue est survenue (502).',
    details: [],
  });
});

test('une réponse réussie mais illisible est un échec', async () => {
  reply = { status: 200, body: '<html>Une autre page</html>' };
  expect((await failure('/v1/admin/accounts')).status).toBe(200);
});

test('une connexion coupée est un échec sans statut', async () => {
  reply = 'coupe';
  const error = await failure('/v1/admin/accounts');
  expect(error.status).toBeNull();
  expect(error.message).toMatch(/^Connexion au serveur impossible/);
});

test('un serveur muet est abandonné après 20 secondes', async () => {
  reply = 'muet';
  const timeout = AbortSignal.timeout.bind(AbortSignal);
  const spy = vi
    .spyOn(AbortSignal, 'timeout')
    .mockImplementation(() => timeout(50));
  const error = await failure('/v1/admin/accounts');
  expect(error.status).toBeNull();
  expect(error.message).toMatch(/^Le serveur met trop de temps/);
  expect(spy).toHaveBeenCalledWith(20_000);
});

test.each(['refus', 'coupe'] as const)(
  'une erreur ne contient ni jeton ni mot de passe (%s)',
  async (cas) => {
    reply = cas === 'refus' ? { status: 401, body: '{"message":"x"}' } : cas;
    const error = await failure('/v1/admin/auth/password', {
      method: 'POST',
      body: { currentPassword: 'mot-de-passe-secret' },
      token: 'jeton-secret',
    });
    expect(inspect(error, { depth: null, showHidden: true })).not.toContain(
      'secret',
    );
  },
);
