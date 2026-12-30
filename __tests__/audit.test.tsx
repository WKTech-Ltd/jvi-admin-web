import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import AuditPage from '@/app/(panel)/audit/page';
import type { AuditEvent, AuditIntegrity } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

// Comme Next.js, suit l'adresse, `pushState` et bouton Précédent compris.
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (onChange: () => void) => {
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  };
  return {
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(subscribe, () => window.location.search),
      ),
  };
});

const EUNOCK = 'a1b2c3d4-0000-4000-8000-000000000001';
const AWA = 'a1b2c3d4-0000-4000-8000-000000000002';

let nextId = 0;
const event = (fields: Partial<AuditEvent> = {}): AuditEvent => ({
  id: `e${nextId++}`,
  actorAdminId: EUNOCK,
  actorName: 'Eunock',
  action: 'audit.read',
  outcome: 'success',
  targetType: 'audit',
  targetId: 'admin-events',
  targetName: null,
  previousValue: null,
  newValue: null,
  createdAt: '2026-12-29T12:00:00.000Z',
  ...fields,
});
const onAccount = { targetType: 'admin', targetId: AWA, targetName: 'Awa' };

const intact: AuditIntegrity = {
  status: 'intact',
  protectedSince: '2026-12-01T12:00:00.000Z',
  checkedEvents: 120,
  unverifiableEvents: 0,
  anomalyCount: 0,
  anomalies: [],
};

let events: AuditEvent[];
let total: number;
let integrity: AuditIntegrity;
/** Statut renvoyé par une route, 200 sinon. */
let failures: Record<string, number>;
/** Recherches reçues par l'API, et nombre de vérifications demandées. */
let searches: Record<string, string>[];
let checks: number;

const page = () => render(<AuditPage />);
const open = (address: string) =>
  window.history.replaceState(null, '', address);
const table = async (month: string) =>
  within(await screen.findByRole('table', { name: month }));
/** Le texte de chaque ligne d'un mois, colonne par colonne. */
const rows = async (month: string) =>
  (await table(month))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );
const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input,select' });
const fill = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const loaded = () => screen.findAllByRole('table');
const lastSearch = async (count: number) => {
  await waitFor(() => expect(searches).toHaveLength(count));
  return searches[count - 1];
};

beforeAll(() => {
  const push = window.history.pushState.bind(window.history);
  window.history.pushState = (...args) => {
    push(...args);
    window.dispatchEvent(new Event('popstate'));
  };
});

beforeEach(() => {
  open('/audit');
  events = [event()];
  total = 1;
  integrity = intact;
  failures = {};
  searches = [];
  checks = 0;
  vi.stubGlobal('fetch', async (address: string) => {
    const { pathname, searchParams } = new URL(address);
    const route = pathname.split('/').at(-1)!;
    const json = (body: object) =>
      new Response(JSON.stringify(body), { status: failures[route] ?? 200 });
    if (route === 'events') {
      const { limit, ...search } = Object.fromEntries(searchParams);
      searches.push(search);
      return json({
        events,
        total,
        page: Number(search.page ?? 1),
        limit: Number(limit),
      });
    }
    if (route === 'integrity') {
      checks++;
      return json(integrity);
    }
    if (route === 'accounts') {
      return json({
        accounts: [
          { id: EUNOCK, name: 'Eunock' },
          { id: AWA, name: 'Awa' },
        ],
      });
    }
    return json({});
  });
  openSession({
    accessToken: 'acces',
    refreshToken: 'r',
    admin: {
      id: EUNOCK,
      email: 'eunock@exemple.fr',
      name: 'Eunock',
      role: 'access_manager',
    },
  });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
});

test('l’historique se lit par mois, dans l’ordre de l’API', async () => {
  events = [
    event({ ...onAccount, action: 'account.invite.resend' }),
    event({ action: 'view.privacy', targetId: 'retention' }),
    event({
      action: 'privacy.policy.publish',
      targetType: 'consent-policy',
      targetId: '1.1',
      createdAt: '2026-11-15T12:00:00.000Z',
    }),
  ];
  page();
  expect(await rows('Décembre 2026')).toEqual([
    [
      'Eunock',
      "Renvoi d'une invitation",
      'Awa',
      'Réussie',
      expect.stringMatching(/^29 déc\. 2026/),
    ],
    [
      'Eunock',
      'Consultation des chiffres de confidentialité',
      'Fidélité',
      'Réussie',
      expect.any(String),
    ],
  ]);
  expect((await rows('Novembre 2026'))[0].slice(1, 3)).toEqual([
    'Publication de la politique',
    'Version 1.1',
  ]);
});

test('une action inconnue du panel garde son code', async () => {
  events = [
    event({
      action: 'account.nouveau' as AuditEvent['action'],
      actorName: null,
      targetType: null,
      targetId: null,
    }),
    // Un nom que tout objet JavaScript possède.
    event({ action: 'constructor' as AuditEvent['action'] }),
  ];
  page();
  const [unknown, trap] = await rows('Décembre 2026');
  expect(unknown.slice(0, 3)).toEqual([
    'Non identifié',
    'account.nouveau',
    '—',
  ]);
  expect(trap[1]).toBe('constructor');
});

test('un changement montre la valeur d’avant et celle d’après', async () => {
  const roles = { previousValue: 'operations', newValue: 'privacy' };
  events = [
    event({ ...onAccount, action: 'account.role.change', ...roles }),
    event({ ...onAccount, action: 'account.invite', newValue: 'operations' }),
    event({
      ...onAccount,
      action: 'account.status.change',
      outcome: 'failure',
      newValue: 'suspended',
    }),
    event({
      action: 'privacy.policy.publish',
      previousValue: '1.0',
      newValue: '1.1',
    }),
  ];
  page();
  const actions = (await rows('Décembre 2026')).map((row) => row[1]);
  expect(actions).toEqual([
    'Changement de rôleOpérations →devient Confidentialité',
    'InvitationOpérations',
    'Changement de statutDemandé : Suspendu',
    'Publication de la politique1.0 →devient 1.1',
  ]);
});

test('une action refusée se distingue d’une action ratée', async () => {
  events = [
    event({
      action: 'access.denied',
      outcome: 'failure',
      targetType: 'route',
      targetId: 'GET /v1/admin/audit/events',
    }),
    event({ ...onAccount, action: 'account.invite.email', outcome: 'failure' }),
  ];
  page();
  const [refused, failed] = await rows('Décembre 2026');
  expect(refused.slice(1, 4)).toEqual([
    'Accès sans le rôle nécessaire',
    'GET /v1/admin/audit/events',
    'Refusée',
  ]);
  expect(failed[3]).toBe('Échouée');
});

test('on retrouve qui a changé un rôle, et quand', async () => {
  page();
  await loaded();
  fill('Action', 'account.role.change');
  fill('Auteur', AWA);
  fill('Du', '2026-12-01');
  fill('Au', '2026-12-31');
  // Chaque lecture laisse une trace : rien ne part avant « Filtrer ».
  expect(searches).toEqual([{}]);

  click('Filtrer');
  const search = {
    actorAdminId: AWA,
    action: 'account.role.change',
    from: '2026-12-01',
    to: '2026-12-31',
  };
  expect(await lastSearch(2)).toEqual(search);
  expect(Object.fromEntries(new URLSearchParams(location.search))).toEqual(
    search,
  );
});

test('les filtres suivent l’adresse, à l’ouverture et au retour', async () => {
  open(`/audit?actorAdminId=${AWA}&action=account.invite&page=2`);
  total = 60;
  page();
  await loaded();
  expect(searches).toEqual([
    { actorAdminId: AWA, action: 'account.invite', page: '2' },
  ]);
  await screen.findByRole('option', { name: 'Awa' });
  expect(field('Auteur').value).toBe(AWA);
  expect(field('Action').value).toBe('account.invite');

  // Une autre recherche repart de la première page.
  fill('Action', 'account.role.change');
  click('Filtrer');
  expect(await lastSearch(2)).toEqual({
    actorAdminId: AWA,
    action: 'account.role.change',
  });

  click('Page 3');
  expect(await lastSearch(3)).toEqual({
    actorAdminId: AWA,
    action: 'account.role.change',
    page: '3',
  });

  window.history.go(-2);
  expect(await lastSearch(4)).toEqual(searches[0]);
  expect(field('Action').value).toBe('account.invite');
});

test('« Effacer » vide les champs et montre tout', async () => {
  open('/audit?action=account.invite');
  page();
  await loaded();
  fill('Du', '2026-12-01');
  click('Effacer');
  expect(await lastSearch(2)).toEqual({});
  expect(location.href).toMatch(/\/audit$/);
  expect(field('Action').value).toBe('');
  expect(field('Du').value).toBe('');

  // Déjà sans filtre : un champ rempli mais pas envoyé se vide aussi.
  fill('Du', '2026-12-01');
  click('Effacer');
  expect(field('Du').value).toBe('');
});

test('refaire la même recherche relit la liste', async () => {
  page();
  await loaded();
  events = [event({ action: 'account.invite' }), event()];
  click('Filtrer');
  expect(await lastSearch(2)).toEqual({});
  await waitFor(async () =>
    expect(await rows('Décembre 2026')).toHaveLength(2),
  );
});

test('un filtre sans résultat le dit', async () => {
  events = [];
  total = 0;
  page();
  await screen.findByText('Aucune action ne correspond à ces filtres.');
});

test('sans la liste des comptes, le reste marche encore', async () => {
  open(`/audit?actorAdminId=${AWA}`);
  failures = { accounts: 500 };
  page();
  await loaded();
  await screen.findByText("La liste des comptes n'a pas pu être chargée.");
  // L'auteur demandé reste choisi : la liste est toujours filtrée.
  expect(field('Auteur').value).toBe(AWA);
  fill('Action', 'account.invite');
  click('Filtrer');
  expect(await lastSearch(2)).toEqual({
    actorAdminId: AWA,
    action: 'account.invite',
  });
});

test('un échec de lecture se réessaie', async () => {
  failures = { events: 500 };
  page();
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toMatch(/Le serveur a rencontré une erreur/);
  failures = {};
  click('Réessayer');
  await loaded();
});

test('l’écran ne propose rien pour modifier l’historique', async () => {
  page();
  await loaded();
  expect(
    screen.getAllByRole('button').map((button) => button.textContent),
  ).toEqual(["Vérifier l'intégrité", 'Effacer', 'Filtrer']);
  expect(screen.queryAllByRole('link')).toEqual([]);
});

const check = async () => {
  page();
  await loaded();
  expect(checks).toBe(0);
  click("Vérifier l'intégrité");
  await waitFor(() => expect(checks).toBe(1));
};
const verdict = () =>
  waitFor(() => {
    const text = screen
      .getAllByRole('status')
      .map((zone) => zone.textContent)
      .join('');
    expect(text).not.toBe('');
    return text;
  });

test('l’intégrité se vérifie au clic, avec sa date de départ', async () => {
  await check();
  expect(await verdict()).toBe('Historique intact. Entrées vérifiées : 120.');
  screen.getByText(/Historique protégé depuis le 1 déc\. 2026/);
  expect(screen.queryByRole('list')).toBeNull();
});

test('un historique modifié montre chaque anomalie', async () => {
  integrity = {
    ...intact,
    status: 'altered',
    anomalyCount: 250,
    anomalies: [
      { type: 'chain_altered', at: '2026-12-05T12:00:00.000Z' },
      {
        type: 'modified',
        eventId: 'e7',
        seq: 7,
        createdAt: '2026-12-02T12:00:00.000Z',
      },
      { type: 'missing', fromSeq: 9, toSeq: 9 },
      { type: 'missing', fromSeq: 11, toSeq: 14 },
      {
        type: 'unsigned',
        eventId: 'e99',
        createdAt: '2026-12-03T12:00:00.000Z',
      },
    ],
  };
  await check();
  expect(await verdict()).toBe(
    "Historique modifié hors de l'application. Anomalies : 250.",
  );
  const items = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(items).toEqual([
    expect.stringMatching(/^Protection de l'historique altérée.* 5 déc\. 2026/),
    expect.stringMatching(/^Entrée n° 7, du 2 déc\. 2026.* : modifiée\.$/),
    'Entrée n° 9 : supprimée.',
    'Entrées n° 11 à 14 : supprimées.',
    expect.stringMatching(/^Entrée e99, datée du 3 déc\. 2026.* ajoutée/),
  ]);
  screen.getByText('Seules les 5 premières anomalies sont affichées.');
});

test('une vérification incomplète ne passe pas pour réussie', async () => {
  integrity = { ...intact, status: 'incomplete', unverifiableEvents: 4 };
  await check();
  expect(await verdict()).toMatch(/^Vérification incomplète\..* 4 sur 120\./);
});

test('un échec efface le résultat précédent', async () => {
  await check();
  await verdict();
  failures = { integrity: 429 };
  click("Vérifier l'intégrité");
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toMatch(/Trop de demandes en peu de temps/);
  expect(screen.queryByText(/Historique intact/)).toBeNull();
});
