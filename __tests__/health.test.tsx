import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import HealthPage from '@/app/(panel)/sante/page';
import type { MonitoringStatus, QueueHealth, Session } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

const idle: QueueHealth = {
  status: 'up',
  waiting: 0,
  active: 0,
  completed: 12,
  failed: 0,
  delayed: 0,
};
/** Ce que l'API renvoie pour une file qui n'a pas répondu à temps. */
const silent: QueueHealth = { ...idle, status: 'down', completed: 0 };

const healthy: MonitoringStatus = {
  dependencies: { neo4j: 'up', redis: 'up' },
  queues: {
    transcription: idle,
    emotion: idle,
    expense: idle,
    story: idle,
    notification: idle,
    embedding: idle,
    transaction: idle,
  },
  modules: {
    transcription: 'up',
    emotion: 'up',
    expense: 'up',
    embedding: 'up',
    dialogue: 'up',
    story: 'up',
    notification: 'up',
    mail: 'up',
  },
};

const session: Session = {
  accessToken: 'acces',
  refreshToken: 'r',
  admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role: 'operations' },
};

/** Ce que répond l'API : un état, un statut d'erreur, ou rien. */
let reply: MonitoringStatus | number | 'injoignable';
let calls: string[];

const withQueues = (queues: Partial<MonitoringStatus['queues']>) => ({
  ...healthy,
  queues: { ...healthy.queues, ...queues },
});

/** Le texte de chaque ligne du tableau, colonne par colonne. */
const rows = async () =>
  within(await screen.findByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        // `toLocaleString` sépare les milliers par une espace insécable fine.
        .map((cell) => cell.textContent.replace(/\s/g, ' ')),
    );

/** Le texte de chaque jauge, dans l'ordre. */
const gauges = async () =>
  within(await screen.findByRole('list', { name: 'Fonctions principales' }))
    .getAllByRole('listitem')
    .map((gauge) => gauge.textContent);

const summary = () => screen.getByRole('status').textContent;

beforeEach(() => {
  calls = [];
  vi.stubGlobal('fetch', async (address: string) => {
    calls.push(new URL(address).pathname);
    if (reply === 'injoignable') throw new TypeError('Failed to fetch');
    return typeof reply === 'number'
      ? new Response('{}', { status: reply })
      : new Response(JSON.stringify(reply));
  });
  openSession(session);
});

function open(answer: typeof reply) {
  reply = answer;
  render(<HealthPage />);
}

afterEach(async () => {
  cleanup();
  reply = healthy;
  await logOut();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('tout va bien : une phrase le dit, puis une ligne par partie', async () => {
  open(healthy);
  const works = ['Fonctionne', '0', '0', '0', '—'];
  expect(await rows()).toEqual([
    ['Base de données (Neo4j)', 'Fonctionne', '—', '—', '—', '—'],
    ['Gestion des files (Redis)', 'Fonctionne', '—', '—', '—', '—'],
    ['Transcription des récits dictés', ...works],
    ['Détection des émotions', ...works],
    ['Détection des dépenses', ...works],
    ['Restitutions et bilans', ...works],
    ['Notifications', ...works],
    ['Indexation des récits', ...works],
    ['Suivi des transactions', ...works],
    ['Dialogue avec le passé', 'Fonctionne', '—', '—', '—', '—'],
    ['Courriels', 'Fonctionne', '—', '—', '—', '—'],
  ]);
  expect(summary()).toMatch(/^Tout fonctionne : aucun problème sur les 11/);
});

test('une file en panne passe en premier, avec ses échecs récents', async () => {
  open(
    withQueues({
      story: { ...idle, status: 'down', waiting: 1250, active: 2, failed: 6 },
    }),
  );
  expect((await rows())[0]).toEqual([
    'Restitutions et bilans',
    "Trop d'échecs",
    '1 250',
    '2',
    '6',
    'Élevée',
  ]);
  expect(summary()).toBe('1 partie sur 11 a un problème.');
  screen.getByRole('columnheader', { name: /Échecs en 15 min/ });
});

test('une file muette n’affiche jamais zéro échec', async () => {
  open(withQueues({ emotion: silent }));
  expect((await rows())[0]).toEqual([
    'Détection des émotions',
    'Ne répond pas',
    'Inconnu',
    'Inconnu',
    'Inconnu',
    'Élevée',
  ]);
});

test('les jauges montrent les quatre fonctions principales, sans pourcentage', async () => {
  open(
    withQueues({
      story: { ...idle, status: 'down', failed: 6 },
      expense: silent,
    }),
  );
  expect(await gauges()).toEqual([
    'Transcription des récits dictésFonctionne0 Échecs en 15 min',
    'Détection des émotionsFonctionne0 Échecs en 15 min',
    "Restitutions et bilansTrop d'échecs6 Échecs en 15 min",
    'Détection des dépensesNe répond pasInconnu Échecs en 15 min',
  ]);
});

test('à 100 échecs, l’API a cessé de compter', async () => {
  open(
    withQueues({ mail: { ...idle, status: 'down', failed: 100 } } as object),
  );
  expect((await rows())[0].at(-2)).toBe('100 ou plus');
});

test('un module en erreur compte, même si sa file va bien ou s’il n’en a pas', async () => {
  open({
    ...healthy,
    modules: { ...healthy.modules, emotion: 'down', mail: 'down' },
  });
  const [emotion, mail, ...others] = await rows();
  expect(emotion).toEqual([
    'Détection des émotions',
    expect.stringMatching(/^Erreurs répétées.*nouveaux essais compris/),
    '0',
    '0',
    '0',
    'Moyenne',
  ]);
  expect(mail[0]).toBe('Courriels');
  expect(others.every(([, state]) => state === 'Fonctionne')).toBe(true);
  expect(summary()).toBe('2 parties sur 11 ont un problème.');
});

test('sans Redis, ce que l’API n’a pas pu vérifier n’est pas dit en marche', async () => {
  const queues = Object.fromEntries(
    Object.keys(healthy.queues).map((name) => [name, silent]),
  ) as MonitoringStatus['queues'];
  open({ ...healthy, dependencies: { neo4j: 'up', redis: 'down' }, queues });
  const states = (await rows()).map(([name, state]) => [name, state]);
  expect(states[0]).toEqual(['Gestion des files (Redis)', 'Ne répond pas']);
  expect(states.slice(-3)).toEqual([
    ['Dialogue avec le passé', expect.stringMatching(/^Non vérifié/)],
    ['Courriels', expect.stringMatching(/^Non vérifié/)],
    ['Base de données (Neo4j)', 'Fonctionne'],
  ]);
  expect(summary()).toBe(
    '8 parties sur 11 ont un problème. Impossible à vérifier : 2.',
  );
});

test('une partie inconnue du panel garde son code et compte aussi', async () => {
  open({
    ...healthy,
    modules: { ...healthy.modules, ...{ backup: 'down' } },
  });
  expect((await rows())[0][0]).toBe('backup');
  expect(summary()).toBe('1 partie sur 12 a un problème.');
});

test('rien ne s’actualise seul : seul le bouton relit, et l’heure suit', async () => {
  vi.useFakeTimers({
    now: new Date('2026-12-31T10:00:00'),
    shouldAdvanceTime: true,
  });
  // Ouverte à cette heure-là, pour que son jeton n'ait pas à être renouvelé.
  openSession(session);
  open(healthy);
  await screen.findByText(/^Mis à jour : 31 déc\. 2026.*10:00$/);
  await vi.advanceTimersByTimeAsync(10 * 60_000);
  expect(calls).toEqual(['/v1/admin/monitoring/status']);

  reply = withQueues({ emotion: silent });
  fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }));
  await screen.findByText(/^Mis à jour : .*10:10$/);
  expect(calls).toHaveLength(2);
  expect(summary()).toBe('1 partie sur 11 a un problème.');
});

test('une API injoignable est annoncée comme une panne, sans ancien état', async () => {
  open(healthy);
  await rows();
  reply = 'injoignable';
  fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /^L'API ne répond pas du tout\..*sans doute en panne/,
  );
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByText(/Mis à jour/)).toBeNull();

  reply = healthy;
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  await waitFor(() => expect(summary()).toMatch(/^Tout fonctionne/));
});

test('une erreur du serveur est annoncée comme une panne', async () => {
  open(500);
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /erreur \(500\).*base de données ou Redis est sans doute en panne/,
  );
});

test('un refus garde son message : le service n’est pas en cause', async () => {
  open(429);
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /^Trop de demandes/,
  );
});
