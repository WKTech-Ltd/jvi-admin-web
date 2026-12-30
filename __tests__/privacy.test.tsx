import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import PrivacyPage from '@/app/(panel)/confidentialite/page';
import type { ConsentPolicyHistory, EncryptionStatus } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

const encrypted = (count: number) => ({ encrypted: count, clear: 0 });
const allEncrypted: EncryptionStatus = {
  entries: 1250,
  fields: {
    title: encrypted(900),
    aiTitle: encrypted(350),
    content: encrypted(1250),
    mood: encrypted(40),
    tags: encrypted(12),
    emotion: encrypted(1200),
    pendingExpenses: encrypted(0),
  },
  usersWithKey: 31,
};
const INITIAL = {
  version: '1.0',
  publishedAt: null,
  changes: null,
  asksConsent: true,
};

let encryption: EncryptionStatus;
let versions: ConsentPolicyHistory['versions'];
/** Statut renvoyé par une route, 200 sinon. */
let failures: Record<string, number>;

/** Le texte de chaque ligne d'un tableau, colonne par colonne. */
const rows = async (name: string | RegExp) =>
  within(await screen.findByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        // `toLocaleString` sépare les milliers par une espace insécable fine.
        .map((cell) => cell.textContent.replace(/\s/g, ' ')),
    );
const fields = () => rows(/par type de donnée/);

beforeEach(() => {
  encryption = allEncrypted;
  versions = [INITIAL];
  failures = {};
  vi.stubGlobal('fetch', async (address: string) => {
    const route = new URL(address).pathname.split('/').at(-1)!;
    const body = {
      'encryption-status': encryption,
      'consent-policy': { versions },
    }[route];
    return new Response(JSON.stringify(body ?? {}), {
      status: failures[route] ?? 200,
    });
  });
  openSession({
    accessToken: 'acces',
    refreshToken: 'r',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role: 'privacy' },
  });
  render(<PrivacyPage />);
});

/** Rouvre l'écran, après avoir changé ce que répond l'API. */
function reopen() {
  cleanup();
  render(<PrivacyPage />);
}

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
});

test('le chiffrement se lit en nombres, par type de donnée', async () => {
  expect(await fields()).toEqual([
    ['Titre saisi', '900', '0'],
    ["Titre proposé par l'IA", '350', '0'],
    ['Texte du récit', '1 250', '0'],
    ['Humeur', '40', '0'],
    ['Étiquettes', '12', '0'],
    ['Émotion détectée', '1 200', '0'],
    ['Dépenses à préciser', '0', '0'],
  ]);
  screen.getByText(/^Récits enregistrés : 1\s250$/);
});

test('sans valeur en clair, l’écran ne promet rien de plus', async () => {
  await fields();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.body.textContent).not.toMatch(/sécurisé/i);
  screen.getByText(/sans vérifier qu'elles se déchiffrent/);
});

test('une seule valeur en clair suffit à alerter', async () => {
  encryption = {
    ...allEncrypted,
    fields: { ...allEncrypted.fields, tags: { encrypted: 11, clear: 1 } },
  };
  reopen();
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /ne sont pas chiffrées\. Valeurs en clair : 1\./,
  );
  expect((await fields())[4]).toEqual(['Étiquettes', '11', '1']);
});

test('un type de donnée inconnu du panel compte aussi', async () => {
  encryption = {
    ...allEncrypted,
    fields: {
      ...allEncrypted.fields,
      ...{ location: { encrypted: 0, clear: 3 } },
    },
  };
  reopen();
  expect((await fields()).at(-1)).toEqual(['location', '0', '3']);
  expect(screen.getByRole('alert').textContent).toMatch(/en clair : 3\./);
});

test('la version de départ n’a ni date ni résumé', async () => {
  expect(await rows('En vigueur')).toEqual([
    [
      '1.0',
      'MajeureAccord demandé à chacun',
      'Version de départ, sans résumé.',
      'Sans date',
    ],
  ]);
  expect(screen.queryByRole('table', { name: 'Versions passées' })).toBeNull();
});

test('les versions passées restent lisibles sous celle en vigueur', async () => {
  versions = [
    {
      version: '2.1',
      publishedAt: '2027-02-10T12:00:00.000Z',
      changes: { fr: 'Une phrase corrigée.', en: 'One sentence fixed.' },
      asksConsent: false,
    },
    {
      version: '2.0',
      publishedAt: '2027-01-05T12:00:00.000Z',
      changes: { fr: 'Nouveau prestataire.', en: 'New provider.' },
      asksConsent: true,
    },
    INITIAL,
  ];
  reopen();
  const [current, ...others] = await rows('En vigueur');
  expect(others).toEqual([]);
  expect(current).toEqual([
    '2.1',
    'MineureInformation seulement',
    'Une phrase corrigée.Version anglaiseOne sentence fixed.',
    expect.stringMatching(/^10 févr\. 2027/),
  ]);
  const past = await rows('Versions passées');
  expect(past.map(([version]) => version)).toEqual(['2.0', '1.0']);
  expect(past[0][1]).toBe('MajeureAccord demandé à chacun');
  expect(screen.getByText('New provider.').lang).toBe('en');
});

test('un bloc en échec laisse l’autre s’afficher', async () => {
  failures = { 'encryption-status': 500 };
  reopen();
  await rows('En vigueur');
  await screen.findByRole('alert');
  failures = {};
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await fields()).toHaveLength(7);
});

test('le bouton mène à la publication, et rien ne se règle ici', async () => {
  await fields();
  await rows('En vigueur');
  expect(
    screen
      .getByRole('link', { name: 'Publier une version' })
      .getAttribute('href'),
  ).toBe('/confidentialite/publier');
  expect(screen.queryAllByRole('button')).toEqual([]);
  expect(screen.queryAllByRole('switch')).toEqual([]);
});
