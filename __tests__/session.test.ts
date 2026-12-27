// @vitest-environment node
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from 'vitest';
import type { Session } from '@/lib/api-types';

type Reply = { status: number; body: object } | 'coupe';

// Un vrai serveur HTTP : il répond dans l'ordre de `replies` et note les appels.
let server: Server;
let replies: Reply[];
let calls: { path?: string; token?: string; body: unknown }[];
let session: typeof import('@/lib/session');

const opened: Session = {
  accessToken: 'acces-1',
  refreshToken: 'renouvellement-1',
  admin: {
    id: 'a1',
    email: 'a@exemple.fr',
    name: 'Awa',
    role: 'access_manager',
  },
};
const ok: Reply = { status: 200, body: { total: 3 } };
const expired: Reply = {
  status: 401,
  body: { code: 'ADMIN_SESSION_REQUIRED' },
};
const renewed = (n: number): Reply => ({
  status: 200,
  body: { accessToken: `acces-${n}`, refreshToken: `renouvellement-${n}` },
});

const read = (token: string) => ({
  path: '/v1/admin/accounts',
  token: `Bearer ${token}`,
  body: null,
});
const renewal = (refreshToken: string) => ({
  path: '/v1/admin/auth/refresh',
  token: undefined,
  body: { refreshToken },
});

const later = (minutes: number) =>
  vi.setSystemTime(Date.now() + minutes * 60_000);

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    calls.push({
      path: request.url,
      token: request.headers.authorization,
      body: body ? JSON.parse(body) : null,
    });
    const reply = replies.shift();
    if (!reply || reply === 'coupe') return void request.socket.destroy();
    response.writeHead(reply.status).end(JSON.stringify(reply.body));
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  vi.stubEnv('NEXT_PUBLIC_API_URL', `http://localhost:${port}`);
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.resetModules();
  session = await import('@/lib/session');
  session.openSession(opened);
  calls = [];
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(() => {
  vi.unstubAllEnvs();
  server.closeAllConnections();
  server.close();
});

test('la session ouverte donne le profil et signe les requêtes', async () => {
  replies = [ok];
  expect(session.getAdmin()).toEqual(opened.admin);
  expect(await session.callWithSession('/v1/admin/accounts')).toEqual(ok.body);
  expect(calls).toEqual([read('acces-1')]);
});

test('recharger la page ne laisse rien de la session', async () => {
  vi.resetModules();
  const reloaded = await import('@/lib/session');
  expect(reloaded.getAdmin()).toBeNull();
});

test('un jeton de moins de 14 minutes sert tel quel', async () => {
  replies = [ok];
  later(13.9);
  await session.callWithSession('/v1/admin/accounts');
  expect(calls).toEqual([read('acces-1')]);
});

test('à 14 minutes, le jeton est renouvelé avant la requête', async () => {
  replies = [renewed(2), ok, ok];
  later(14);
  await session.callWithSession('/v1/admin/accounts');
  await session.callWithSession('/v1/admin/accounts');
  expect(calls).toEqual([
    renewal('renouvellement-1'),
    read('acces-2'),
    read('acces-2'),
  ]);
  expect(session.getAdmin()).toEqual(opened.admin);
});

test('chaque renouvellement présente le dernier jeton reçu', async () => {
  replies = [renewed(2), ok, renewed(3), ok];
  later(14);
  await session.callWithSession('/v1/admin/accounts');
  later(14);
  await session.callWithSession('/v1/admin/accounts');
  expect(calls.filter(({ token }) => !token)).toEqual([
    renewal('renouvellement-1'),
    renewal('renouvellement-2'),
  ]);
});

test('une session refusée est renouvelée, puis la requête relancée à l’identique', async () => {
  replies = [expired, renewed(2), ok];
  const body = { role: 'privacy' };
  const result = await session.callWithSession('/v1/admin/accounts/b2/role', {
    method: 'PATCH',
    body,
  });
  expect(result).toEqual(ok.body);
  const path = '/v1/admin/accounts/b2/role';
  expect(calls).toEqual([
    { path, token: 'Bearer acces-1', body },
    renewal('renouvellement-1'),
    { path, token: 'Bearer acces-2', body },
  ]);
});

test('la requête n’est relancée qu’une fois', async () => {
  replies = [expired, renewed(2), expired];
  await expect(
    session.callWithSession('/v1/admin/accounts'),
  ).rejects.toMatchObject({ status: 401 });
  expect(calls).toHaveLength(3);
});

test('un mot de passe refusé ne renouvelle rien', async () => {
  replies = [{ status: 401, body: { message: 'Identifiants invalides.' } }];
  await expect(
    session.callWithSession('/v1/admin/auth/password', {
      method: 'POST',
      body: { currentPassword: 'faux', newPassword: 'nouveau' },
    }),
  ).rejects.toMatchObject({ status: 401 });
  expect(calls).toHaveLength(1);
  expect(session.getAdmin()).toEqual(opened.admin);
});

test('un renouvellement refusé vide la mémoire, sans relancer la requête', async () => {
  replies = [expired, expired];
  await expect(
    session.callWithSession('/v1/admin/accounts'),
  ).rejects.toMatchObject({ status: 401 });
  expect(calls).toHaveLength(2);
  expect(session.getAdmin()).toBeNull();
});

test('un renouvellement sans réponse garde la session', async () => {
  replies = ['coupe', renewed(2), ok];
  later(14);
  await expect(
    session.callWithSession('/v1/admin/accounts'),
  ).rejects.toMatchObject({ status: null });
  expect(session.getAdmin()).toEqual(opened.admin);
  expect(await session.callWithSession('/v1/admin/accounts')).toEqual(ok.body);
});
