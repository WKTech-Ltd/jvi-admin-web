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
type Call = { path?: string; token?: string; body: unknown };

// Un vrai serveur HTTP : il répond dans l'ordre de `replies` et note les appels.
let server: Server;
let replies: Reply[];
let calls: Call[];
/** Remplace `replies` quand l'ordre d'arrivée n'est pas connu d'avance. */
let answer: ((call: Call) => Reply | Promise<Reply>) | null;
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
    const call: Call = {
      path: request.url,
      token: request.headers.authorization,
      body: body ? JSON.parse(body) : null,
    };
    calls.push(call);
    const reply = answer ? await answer(call) : replies.shift();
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
  answer = null;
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

/**
 * La règle du backend : présenter un jeton de renouvellement déjà utilisé ferme
 * la session. Le jeton d'accès de départ est expiré.
 */
function backend({ closed = false } = {}) {
  let current = 1;
  return ({ path, token, body }: Call): Reply => {
    if (path === '/v1/admin/auth/refresh') {
      const { refreshToken } = body as { refreshToken: string };
      closed ||= refreshToken !== `renouvellement-${current}`;
      return closed ? expired : renewed(++current);
    }
    const valid = current > 1 && token === `Bearer acces-${current}`;
    return valid && !closed ? ok : expired;
  };
}

const renewals = () =>
  calls.filter(({ path }) => path === '/v1/admin/auth/refresh');

const readThree = () =>
  Promise.allSettled([
    session.callWithSession('/v1/admin/accounts'),
    session.callWithSession('/v1/admin/audit/events'),
    session.callWithSession('/v1/admin/ai-usage'),
  ]);

test.each([
  ['refusées avec un jeton expiré', 0, 7],
  ['parties après 14 minutes', 14, 4],
])(
  'des requêtes simultanées %s partagent un seul renouvellement',
  async (_cas, minutes, total) => {
    answer = backend();
    later(minutes);
    const success = { status: 'fulfilled', value: ok.body };
    expect(await readThree()).toEqual([success, success, success]);
    expect(renewals()).toEqual([renewal('renouvellement-1')]);
    expect(calls).toHaveLength(total);
  },
);

/** Retient la réponse d'une route jusqu'à l'appel de la fonction renvoyée. */
function hold(path: string, rules: (call: Call) => Reply) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  answer = async (call) => {
    const reply = rules(call);
    if (call.path === path) await held;
    return reply;
  };
  return () => release();
}

test('un refus arrivé après le renouvellement n’en demande pas un second', async () => {
  const release = hold('/v1/admin/ai-usage', backend());
  const slow = session.callWithSession('/v1/admin/ai-usage');
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await session.callWithSession('/v1/admin/accounts');
  release();
  expect(await slow).toEqual(ok.body);
  expect(renewals()).toHaveLength(1);
});

test('un renouvellement refusé arrête toutes les requêtes en attente', async () => {
  answer = backend({ closed: true });
  const refused = {
    status: 'rejected',
    reason: { status: 401, code: 'ADMIN_SESSION_REQUIRED' },
  };
  expect(await readThree()).toMatchObject([refused, refused, refused]);
  expect(renewals()).toHaveLength(1);
  expect(calls).toHaveLength(4);
  expect(session.getAdmin()).toBeNull();
});

const logout = (token: string) => ({
  path: '/v1/admin/auth/logout',
  token: `Bearer ${token}`,
  body: null,
});

test('la déconnexion prévient l’API, puis oublie les jetons et le profil', async () => {
  replies = [{ status: 200, body: { loggedOut: true } }, expired];
  await session.logOut();
  expect(session.getAdmin()).toBeNull();
  await expect(
    session.callWithSession('/v1/admin/accounts'),
  ).rejects.toMatchObject({ status: 401 });
  expect(calls).toEqual([
    logout('acces-1'),
    { path: '/v1/admin/accounts', token: undefined, body: null },
  ]);
});

test.each<[string, Reply]>([
  ['hors ligne', 'coupe'],
  ['avec un serveur en panne', { status: 500, body: {} }],
])('la déconnexion vide la mémoire même %s', async (_cas, reply) => {
  replies = [reply];
  await session.logOut();
  expect(session.getAdmin()).toBeNull();
  expect(calls).toEqual([logout('acces-1')]);
});

test('avec un jeton expiré, la session est quand même fermée côté serveur', async () => {
  answer = backend();
  await session.logOut();
  expect(calls).toEqual([
    logout('acces-1'),
    renewal('renouvellement-1'),
    logout('acces-2'),
  ]);
  expect(session.getAdmin()).toBeNull();
});

test('se déconnecter sans session n’appelle pas l’API', async () => {
  replies = [ok];
  await session.logOut();
  await session.logOut();
  expect(calls).toHaveLength(1);
});

const other: Session = {
  accessToken: 'acces-autre',
  refreshToken: 'renouvellement-autre',
  admin: { ...opened.admin, id: 'b2', name: 'Bio' },
};

test.each<[string, Reply]>([
  ['accordé', renewed(2)],
  ['refusé', expired],
])(
  'un renouvellement %s après la déconnexion ne change plus rien',
  async (_cas, late) => {
    const release = hold('/v1/admin/auth/refresh', ({ path }) => {
      if (path === '/v1/admin/auth/refresh') return late;
      return path === '/v1/admin/auth/logout' ? ok : expired;
    });
    const pending = session
      .callWithSession('/v1/admin/accounts')
      .catch((error: unknown) => error);
    await vi.waitFor(() => expect(renewals()).toHaveLength(1));
    await session.logOut();
    expect(session.getAdmin()).toBeNull();
    session.openSession(other);
    release();
    expect(await pending).toMatchObject({ status: 401 });
    expect(session.getAdmin()).toEqual(other.admin);
    expect(renewals()).toHaveLength(1);
    expect(calls.map(({ token }) => token)).not.toContain('Bearer acces-autre');
  },
);

test('une requête refusée après la déconnexion ne repart pas au nom du suivant', async () => {
  const release = hold('/v1/admin/accounts', ({ path }) =>
    path === '/v1/admin/auth/logout' ? ok : expired,
  );
  const pending = session
    .callWithSession('/v1/admin/accounts')
    .catch((error: unknown) => error);
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await session.logOut();
  session.openSession(other);
  release();
  expect(await pending).toMatchObject({ status: 401 });
  expect(calls).toEqual([read('acces-1'), logout('acces-1')]);
});
