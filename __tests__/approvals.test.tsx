import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { SessionGuard } from '@/app/(panel)/_components/session-guard';
import AccountsPage from '@/app/(panel)/administrateurs/page';
import type { Account, PendingAction } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/administrateurs',
}));

const account = (name: string, fields: Partial<Account> = {}): Account => ({
  id: name,
  email: `${name}@exemple.fr`,
  name,
  role: 'access_manager',
  status: 'active',
  mfaEnabled: true,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  lastLoginAt: '2026-12-29T08:00:00.000Z',
  ...fields,
});
const ME = account('Eunock');
const ACCOUNTS = [
  ME,
  account('Bio'),
  account('Codjo', { status: 'suspended' }),
  account('Awa', { role: 'operations' }),
];

const request = (
  id: string,
  type: PendingAction['type'],
  fields: Partial<PendingAction> = {},
): PendingAction => ({
  id,
  type,
  requestedBy: 'Bio',
  targetAdminId: null,
  email: null,
  name: null,
  requestedRole: null,
  requestedStatus: null,
  status: 'pending',
  createdAt: '2026-12-30T12:00:00.000Z',
  resolvedBy: null,
  resolvedAt: null,
  ...fields,
});
const INVITE = request('d1', 'invite_access_manager', {
  name: 'Dossi',
  email: 'dossi@exemple.fr',
});
const PROMOTE = request('d2', 'change_access_manager_role', {
  targetAdminId: 'Awa',
  requestedRole: 'access_manager',
});
const DEMOTE = request('d3', 'change_access_manager_role', {
  targetAdminId: 'Codjo',
  requestedRole: 'privacy',
});
const SUSPEND_ME = request('d4', 'change_access_manager_status', {
  targetAdminId: 'Eunock',
  requestedStatus: 'suspended',
});
const REACTIVATE = request('d5', 'change_access_manager_status', {
  targetAdminId: 'Codjo',
  requestedStatus: 'active',
});
const MINE = { ...REACTIVATE, id: 'd6', requestedBy: 'Eunock' };

type Reply = { status: number; body?: object };
const approved: Reply = { status: 200, body: { status: 'approved' } };

/** Les demandes que l'API a en base, et sa réponse aux décisions. */
let requests: PendingAction[];
let reply: Reply;
let reads: string[];
let decisions: string[];
/** Les chemins que l'API n'arrive pas à lire. */
let broken: string | undefined;

const ACCOUNTS_PATH = '/v1/admin/accounts';
const section = () =>
  screen.getByRole('region', { name: 'Demandes à approuver' });
const click = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name }));
const dialog = () => screen.getByRole('dialog');
const confirm = (name: string) =>
  fireEvent.click(within(dialog()).getByRole('button', { name }));
const alertText = async () => (await screen.findByRole('alert')).textContent;
const rows = async () => {
  await within(section()).findByRole('table');
  return within(section())
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );
};

const page = () =>
  render(
    <SessionGuard>
      <AccountsPage />
    </SessionGuard>,
  );

// jsdom ne fournit ni showModal, ni close, ni scrollIntoView.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  requests = [];
  reply = approved;
  reads = [];
  decisions = [];
  broken = undefined;
  vi.stubGlobal('fetch', async (address: string, init: RequestInit) => {
    const { pathname, search } = new URL(address);
    const path = pathname.slice(ACCOUNTS_PATH.length) + search;
    const json = (status: number, body: object = {}) =>
      new Response(JSON.stringify(body), { status });
    if (init.method === 'GET') {
      reads.push(path);
      if (path === broken) return json(500);
      return path.startsWith('/approvals')
        ? json(200, { actions: requests, total: requests.length })
        : json(200, {
            accounts: ACCOUNTS,
            total: ACCOUNTS.length,
            page: 1,
            limit: 10,
          });
    }
    // La fermeture de session, en fin de test.
    if (!pathname.startsWith(ACCOUNTS_PATH)) return json(200);
    decisions.push(`${init.method} ${path}`);
    return json(reply.status, reply.body);
  });
  openSession({ accessToken: 'acces', refreshToken: 'r', admin: ME });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('chaque demande dit quoi, pour qui et par qui, avec les noms', async () => {
  requests = [INVITE, PROMOTE, DEMOTE, REACTIVATE];
  page();
  const author = expect.stringMatching(/^Bio30 déc\. 2026/);
  const buttons = 'ApprouverRejeter';
  expect(await rows()).toEqual([
    ['Inviter', 'Dossidossi@exemple.fr', "Gestion d'accès", author, buttons],
    [
      'Changer le rôle',
      'AwaAwa@exemple.fr',
      "Gestion d'accès",
      author,
      buttons,
    ],
    [
      'Changer le rôle',
      'CodjoCodjo@exemple.fr',
      'Confidentialité',
      author,
      buttons,
    ],
    ['Réactiver', 'CodjoCodjo@exemple.fr', 'Actif', author, buttons],
  ]);
});

test('le haut de l’écran compte les demandes en attente', async () => {
  requests = [INVITE, PROMOTE];
  page();
  const link = await screen.findByRole('link', {
    name: '2 demandes en attente',
  });
  expect(link.getAttribute('href')).toBe(`#${section().id}`);
});

test('sans demande, ni compteur ni lecture de plus dans l’historique', async () => {
  page();
  await within(section()).findByText('Aucune demande en attente.');
  expect(screen.queryByRole('link')).toBeNull();
  expect(reads).toEqual(['?page=1&limit=10', '/approvals?limit=100']);
});

test('personne ne peut décider de sa propre demande', async () => {
  requests = [MINE];
  page();
  const [cells] = await rows();
  expect(cells.at(-1)).toBe("En attente d'un autre gestionnaire d'accès");
  expect(within(section()).queryAllByRole('button')).toEqual([]);
});

test('sans les noms, rien ne peut être approuvé', async () => {
  requests = [PROMOTE];
  broken = '?limit=100';
  page();
  expect(await alertText()).toContain('Le serveur a rencontré une erreur');
  expect(screen.queryByRole('button', { name: /^Approuver/ })).toBeNull();
  // La liste des comptes, elle, reste là.
  expect(await screen.findByText('Bio@exemple.fr')).toBeTruthy();
});

test('approuver demande confirmation, puis relit les demandes', async () => {
  requests = [PROMOTE];
  page();
  await click('Approuver : Changer le rôle, Awa');
  expect(dialog().textContent).toContain(
    '« Bio » demande à changer le rôle de « Awa »',
  );
  expect(dialog().textContent).toContain('« Awa » aura tous les droits');
  expect(decisions).toEqual([]);

  requests = [];
  confirm('Approuver');
  await within(section()).findByText('Aucune demande en attente.');
  expect(decisions).toEqual(['POST /approvals/d2/approve']);
  expect(screen.getByRole('status').textContent).toBe(
    "Demande approuvée. « Awa » a maintenant le rôle « Gestion d'accès ».",
  );
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('rejeter prévient que c’est définitif', async () => {
  requests = [REACTIVATE];
  reply = { status: 200, body: { status: 'rejected' } };
  page();
  await click('Rejeter : Réactiver, Codjo');
  expect(dialog().textContent).toContain('Un rejet est définitif');
  requests = [];
  confirm('Rejeter');
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toBe(
      "Demande de « Bio » rejetée. Rien n'a changé.",
    ),
  );
  expect(decisions).toEqual(['POST /approvals/d5/reject']);
});

test('approuver sa propre suspension prévient que c’est son compte', async () => {
  requests = [SUSPEND_ME];
  page();
  expect((await rows())[0][1]).toContain('(vous)');
  await click('Approuver : Suspendre, Eunock');
  expect(dialog().textContent).toContain('ce compte est le vôtre');
});

test('une décision attend une identité confirmée', async () => {
  requests = [PROMOTE];
  page();
  await click('Approuver : Changer le rôle, Awa');
  vi.setSystemTime(Date.now() + 5 * 60_000);
  confirm('Approuver');
  const identity = await screen.findByRole('dialog', {
    name: 'Confirmez votre identité',
  });
  expect(identity.textContent).toContain('approuver la demande de « Bio »');
  expect(decisions).toEqual([]);
});

const LAST = "c'est le dernier gestionnaire d'accès actif";
test.each([
  ['Changer le rôle, Codjo', DEMOTE, LAST],
  ['Suspendre, Eunock', SUSPEND_ME, LAST],
  ['Changer le rôle, Awa', PROMOTE, 'ou le compte a changé entre-temps. Si'],
  ['Inviter, Dossi', INVITE, 'un compte admin utilise déjà cette adresse'],
])('un refus d’approuver s’explique : %s', async (name, asked, reason) => {
  requests = [asked];
  reply = { status: 409 };
  page();
  await click(`Approuver : ${name}`);
  confirm('Approuver');
  const text = await alertText();
  expect(text).toContain('la demande a déjà été traitée');
  expect(text).toContain(reason);
});

test.each([
  ['Approuver', 404],
  ['Rejeter', 409],
])(
  '%s une demande déjà traitée (%i) la retire de la liste',
  async (verb, code) => {
    requests = [PROMOTE];
    reply = { status: code };
    page();
    await click(`${verb} : Changer le rôle, Awa`);
    requests = [];
    confirm(verb);
    expect(await alertText()).toBe('Cette demande a déjà été traitée.');
    await within(section()).findByText('Aucune demande en attente.');
  },
);

test('une invitation approuvée sans courriel mène à « Renvoyer »', async () => {
  requests = [INVITE];
  reply = { status: 503 };
  page();
  await click('Approuver : Inviter, Dossi');
  confirm('Approuver');
  expect(await alertText()).toMatch(/utilisez « Renvoyer l'invitation »/);
  expect(screen.queryByRole('dialog')).toBeNull();
});
