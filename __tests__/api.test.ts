// @vitest-environment node
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';

// Un vrai serveur HTTP : on vérifie ce qui part sur le réseau.
let server: Server;
let api: typeof import('@/lib/api');
let received: { request: IncomingMessage; body: string };
let reply: { status: number; body: string } | null;

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received = { request, body };
    if (!reply) return; // ne répond jamais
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

test('un refus donne le statut et le code, sans rien de la requête', async () => {
  reply = {
    status: 409,
    body: '{"statusCode":409,"code":"CONSENT_POLICY_VERSION_CONFLICT","message":"…"}',
  };
  const error = await api
    .callApi('/v1/admin/privacy/consent-policy', {
      method: 'POST',
      body: { password: 'mot-de-passe-secret' },
      token: 'jeton-secret',
    })
    .catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(api.ApiError);
  expect(error).toMatchObject({
    status: 409,
    code: 'CONSENT_POLICY_VERSION_CONFLICT',
  });
  expect(`${(error as Error).stack} ${JSON.stringify(error)}`).not.toContain(
    'secret',
  );
});

test('une panne qui ne répond pas en JSON garde son statut', async () => {
  reply = { status: 502, body: '<html>Bad Gateway</html>' };
  await expect(api.callApi('/v1/admin/accounts')).rejects.toMatchObject({
    status: 502,
    code: undefined,
  });
});

test('un serveur muet est abandonné après 20 secondes', async () => {
  reply = null;
  const timeout = AbortSignal.timeout.bind(AbortSignal);
  const spy = vi
    .spyOn(AbortSignal, 'timeout')
    .mockImplementation(() => timeout(50));
  await expect(api.callApi('/v1/admin/accounts')).rejects.toMatchObject({
    name: 'TimeoutError',
  });
  expect(spy).toHaveBeenCalledWith(20_000);
});
