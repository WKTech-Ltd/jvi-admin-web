import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Activity } from 'react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { SessionGuard } from '@/app/(panel)/_components/session-guard';
import AccountsPage from '@/app/(panel)/administrateurs/page';
import type { Account } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/administrateurs',
}));

const account = (id: string, fields: Partial<Account> = {}): Account => ({
  id,
  email: `${id}@exemple.fr`,
  name: id,
  role: 'operations',
  status: 'active',
  mfaEnabled: true,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  lastLoginAt: '2026-12-29T08:00:00.000Z',
  ...fields,
});
const ME = account('Eunock', { role: 'access_manager' });
const AWA = account('Awa');
const BIO = account('Bio', { role: 'access_manager' });
const NEVER_OPENED = {
  status: 'invited',
  mfaEnabled: false,
  lastLoginAt: null,
} as const;
const CODJO = account('Codjo', NEVER_OPENED);
const DOSSI = account('Dossi', { status: 'suspended' });
const EKOUE = account('Ekoue', { status: 'suspended', mfaEnabled: false });

type Reply = { status: number; body?: object };
const updated: Reply = { status: 200, body: { status: 'updated' } };
const invited: Reply = { status: 201, body: { status: 'invited' } };
const toApprove: Reply = {
  status: 200,
  body: { status: 'approval_required', actionId: 'd1' },
};

/** Les comptes que l'API a en base, et sa réponse aux actions, dans l'ordre. */
let accounts: Account[];
let replies: Reply[];
/** Lectures de la liste d'un côté, actions de l'autre. */
let reads: string[];
let actions: { method: string; path: string; body: unknown }[];

const PATH = '/v1/admin/accounts';
const row = async (name: string) =>
  (await screen.findByText(`${name}@exemple.fr`)).closest('tr')!;
/** Le nom visible des boutons d'une ligne, « Modifier » par exemple. */
const buttons = async (name: string) =>
  within(await row(name))
    .getAllByRole<HTMLButtonElement>('button')
    .filter((button) => !button.disabled)
    .map((button) => button.textContent);
const click = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name }));
const dialog = () => screen.getByRole('dialog');
/** Le bouton d'une modale, à ne pas confondre avec celui de la liste. */
const clickIn = (name: string) =>
  fireEvent.click(within(dialog()).getByRole('button', { name }));
const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input,select' });
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const status = () => screen.getByRole('status').textContent;
const alertText = async () => (await screen.findByRole('alert')).textContent;

function fillInvitation(role = 'privacy') {
  type('Choisir un rôle', role);
  type('Nom et prénom', ' Awa Diallo ');
  type('Adresse e-mail', 'awa.diallo@exemple.fr');
  clickIn('Continuer');
}

const page = () =>
  render(
    <SessionGuard>
      <AccountsPage />
    </SessionGuard>,
  );

const scrollIntoView = vi.fn();

// jsdom ne fournit ni showModal, ni close, ni scrollIntoView.
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  accounts = [ME, AWA, BIO, CODJO, DOSSI, EKOUE];
  replies = [];
  reads = [];
  actions = [];
  vi.stubGlobal('fetch', async (address: string, init: RequestInit) => {
    const url = new URL(address);
    const json = (code: number, body: object = {}) =>
      new Response(JSON.stringify(body), { status: code });
    // Testées dans `approvals.test.tsx`.
    if (url.pathname.endsWith('/approvals')) {
      return json(200, { actions: [], total: 0 });
    }
    if (init.method === 'GET') {
      reads.push(url.search);
      const page = Number(url.searchParams.get('page'));
      const limit = Number(url.searchParams.get('limit'));
      return json(200, {
        accounts: accounts.slice((page - 1) * limit, page * limit),
        total: accounts.length,
        page,
        limit,
      });
    }
    // La fermeture de session, en fin de test.
    if (!url.pathname.startsWith(PATH)) return json(200);
    actions.push({
      method: init.method!,
      path: url.pathname.slice(PATH.length),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    });
    const reply = replies.shift();
    if (!reply) throw new TypeError('Failed to fetch');
    return json(reply.status, reply.body);
  });
  openSession({ accessToken: 'acces', refreshToken: 'r', admin: ME });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  scrollIntoView.mockClear();
});

test('la liste dit qui a accès, avec quel rôle et depuis quand', async () => {
  page();
  const cells = async (name: string) =>
    within(await row(name))
      .getAllByRole('cell')
      .slice(1, 4)
      .map((cell) => cell.textContent);
  expect(await cells('Awa')).toEqual([
    'Opérations',
    'ActifPasskey enregistrée',
    expect.stringMatching(/^29 déc\. 2026/),
  ]);
  expect(await cells('Codjo')).toEqual([
    'Opérations',
    'Invitation envoyéeSans passkey',
    'Jamais',
  ]);
});

test('chaque compte n’a que les actions que l’API accepte', async () => {
  page();
  expect(await buttons('Awa')).toEqual(['Modifier', 'Suspendre']);
  expect(await buttons('Codjo')).toEqual([
    "Renvoyer l'invitation",
    'Suspendre',
  ]);
  expect(await buttons('Dossi')).toEqual(['Modifier', 'Réactiver']);
  expect(await buttons('Ekoue')).toEqual(["Renvoyer l'invitation"]);
});

test('personne ne peut agir sur son propre compte', async () => {
  page();
  expect((await row('Eunock')).textContent).toContain('(vous)');
  expect(await buttons('Eunock')).toEqual([]);
});

test('la liste se parcourt page par page', async () => {
  accounts = Array.from({ length: 12 }, (_, index) => account(`Admin${index}`));
  page();
  await row('Admin0');
  await click('Page 2');
  await row('Admin11');
  expect(screen.queryByText('Admin0@exemple.fr')).toBeNull();
  expect(reads).toEqual(['?page=1&limit=10', '?page=2&limit=10']);
});

test('une liste non chargée se redemande', async () => {
  const api = fetch;
  vi.stubGlobal('fetch', (address: string, init: RequestInit) =>
    address.includes('/approvals')
      ? api(address, init)
      : Promise.reject(new TypeError()),
  );
  page();
  expect(await alertText()).toMatch(/^Connexion au serveur impossible/);
  vi.stubGlobal('fetch', api);
  await click('Réessayer');
  await row('Awa');
});

test('inviter fait relire l’adresse, puis montre le nouveau compte', async () => {
  page();
  await click('Envoyer une invitation');
  type('Choisir un rôle', 'operations');
  expect(dialog().textContent).toContain('Suit la santé du service');
  fillInvitation();
  expect(dialog().textContent).toContain('awa.diallo@exemple.fr');
  expect(dialog().textContent).toContain("Suit l'usage et la fidélité");
  // Tant que l'adresse n'est pas relue, rien ne part.
  expect(actions).toEqual([]);

  replies = [invited];
  accounts = [account('Nouvelle'), ...accounts];
  clickIn('Envoyer');
  await row('Nouvelle');
  expect(actions).toEqual([
    {
      method: 'POST',
      path: '/invitations',
      body: {
        email: 'awa.diallo@exemple.fr',
        name: 'Awa Diallo',
        role: 'privacy',
      },
    },
  ]);
  expect(status()).toMatch(/^Invitation envoyée à awa\.diallo@exemple\.fr/);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('un double-clic sur « Continuer » n’envoie pas l’invitation', async () => {
  page();
  await click('Envoyer une invitation');
  fillInvitation();
  fireEvent.click(within(dialog()).getByRole('button', { name: 'Envoyer' }), {
    detail: 2,
  });
  expect(actions).toEqual([]);
});

test('une adresse déjà prise s’explique et se corrige sans tout ressaisir', async () => {
  replies = [{ status: 409 }];
  page();
  await click('Envoyer une invitation');
  fillInvitation();
  clickIn('Envoyer');
  expect(await alertText()).toBe('Un compte admin utilise déjà cette adresse.');
  clickIn('Corriger');
  expect(field('Adresse e-mail').value).toBe('awa.diallo@exemple.fr');
  expect(document.activeElement).toBe(field('Adresse e-mail'));
  expect(field('Choisir un rôle').value).toBe('privacy');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('un courriel non parti mène à « Renvoyer », pas à un second envoi', async () => {
  replies = [{ status: 503 }];
  page();
  await click('Envoyer une invitation');
  fillInvitation();
  accounts = [account('Nouvelle', NEVER_OPENED), ...accounts];
  clickIn('Envoyer');
  expect(await alertText()).toMatch(/utilisez « Renvoyer l'invitation »/);
  await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(await buttons('Nouvelle')).toContain("Renvoyer l'invitation");
});

test('renvoyer une invitation ; si le courriel échoue, on peut réessayer', async () => {
  replies = [{ status: 503 }, invited];
  page();
  await click("Renvoyer l'invitation : Codjo");
  expect(dialog().textContent).toContain('Codjo@exemple.fr');
  clickIn('Renvoyer');
  expect(await alertText()).toMatch(/^Le courriel n'est pas parti/);
  clickIn('Renvoyer');
  await waitFor(() => expect(status()).toMatch(/^Nouvelle invitation envoyée/));
  expect(actions.map(({ path }) => path)).toEqual([
    '/Codjo/invitation/resend',
    '/Codjo/invitation/resend',
  ]);
});

test('changer un rôle envoie le nouveau, et met la liste à jour', async () => {
  replies = [updated];
  page();
  await click('Modifier : Awa');
  const submit = within(dialog()).getByRole<HTMLButtonElement>('button', {
    name: 'Modifier',
  });
  expect(submit.disabled).toBe(true);
  type('Choisir un rôle', 'privacy');
  accounts = [account('Awa', { role: 'privacy' })];
  fireEvent.click(submit);
  await waitFor(() =>
    expect(status()).toContain('le rôle « Confidentialité »'),
  );
  expect(actions).toEqual([
    { method: 'PATCH', path: '/Awa/role', body: { role: 'privacy' } },
  ]);
  await waitFor(async () =>
    expect((await row('Awa')).textContent).toContain('Confidentialité'),
  );
});

test.each([
  ['Suspendre : Awa', 'Suspendre', 'Awa', 'suspended', 'est suspendu.'],
  ['Réactiver : Dossi', 'Réactiver', 'Dossi', 'active', 'est réactivé.'],
])('%s demande confirmation', async (open, confirm, id, next, done) => {
  replies = [updated];
  page();
  await click(open);
  expect(actions).toEqual([]);
  clickIn(confirm);
  await waitFor(() => expect(status()).toContain(done));
  expect(actions).toEqual([
    { method: 'PATCH', path: `/${id}/status`, body: { status: next } },
  ]);
  await waitFor(() => expect(reads).toHaveLength(2));
});

test('une demande à approuver n’est jamais annoncée comme faite', async () => {
  replies = [toApprove];
  page();
  await click('Suspendre : Bio');
  expect(dialog().textContent).toContain("devra d'abord approuver");
  clickIn('Suspendre');
  await waitFor(() => expect(status()).toMatch(/^Demande enregistrée/));
  expect(status()).toContain("n'est pas encore suspendu");
  expect((await row('Bio')).textContent).toContain('Actif');
});

test('promouvoir au rôle qui gère les accès prévient d’un accord possible', async () => {
  page();
  await click('Modifier : Awa');
  expect(dialog().textContent).not.toContain('son accord');
  type('Choisir un rôle', 'access_manager');
  expect(dialog().textContent).toContain('son accord sera demandé');
});

test('un rôle insuffisant est refusé une fois, sans redemander la passkey', async () => {
  replies = [{ status: 403 }];
  page();
  await click('Suspendre : Awa');
  clickIn('Suspendre');
  expect(await alertText()).toBe('Vos droits ne permettent pas cette action.');
  expect(actions).toHaveLength(1);
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('un compte modifié entre-temps relit la liste derrière la modale', async () => {
  replies = [{ status: 409 }];
  page();
  await click('Suspendre : Awa');
  accounts = [account('Awa', { status: 'suspended' })];
  clickIn('Suspendre');
  expect(await alertText()).toMatch(/^Ce compte a changé entre-temps/);
  await waitFor(async () =>
    expect((await row('Awa')).textContent).toContain('Suspendu'),
  );
});

test.each([
  ['Suspendre : Awa', 'Suspendre', 'suspendre le compte « Awa »'],
  ['Réactiver : Dossi', 'Réactiver', 'réactiver le compte « Dossi »'],
  ["Renvoyer l'invitation : Codjo", 'Renvoyer', "renvoyer l'invitation"],
])('%s attend une identité confirmée', async (open, confirm, purpose) => {
  page();
  await click(open);
  vi.setSystemTime(Date.now() + 5 * 60_000);
  clickIn(confirm);
  const identity = await screen.findByRole('dialog', {
    name: 'Confirmez votre identité',
  });
  expect(identity.textContent).toContain(`Pour ${purpose}`);
  fireEvent.click(within(identity).getByRole('button', { name: 'Annuler' }));
  expect(await alertText()).toMatch(/^Action annulée/);
  expect(actions).toEqual([]);
  // Rien n'a pu changer : la liste n'est pas relue.
  expect(reads).toHaveLength(1);
});

test('au retour sur la page, ni modale ni ancien message', async () => {
  replies = [updated];
  const route = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <AccountsPage />
    </Activity>
  );
  const { rerender } = render(route('visible'));
  const leaveAndReturn = () => {
    rerender(route('hidden'));
    rerender(route('visible'));
  };
  await click('Suspendre : Awa');
  clickIn('Suspendre');
  await waitFor(() => expect(status()).toContain('est suspendu'));
  leaveAndReturn();
  expect(status()).toBe('');

  await click('Suspendre : Awa');
  leaveAndReturn();
  expect(screen.queryByRole('dialog')).toBeNull();
});
