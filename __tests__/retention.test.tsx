import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { RetentionSection } from '@/app/(panel)/usage/_components/retention-section';
import UsagePage from '@/app/(panel)/usage/page';
import type { RetentionMetric, RetentionReport } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const measured = (
  cohortMonth: string,
  returnedAccounts: number,
  eligibleAccounts: number,
  retentionRatePercent: number,
): RetentionMetric => ({
  cohortMonth,
  status: 'available',
  eligibleAccounts,
  returnedAccounts,
  retentionRatePercent,
});
const hidden = (
  cohortMonth: string,
  status: 'suppressed' | 'pending',
): RetentionMetric => ({
  cohortMonth,
  status,
  eligibleAccounts: null,
  returnedAccounts: null,
  retentionRatePercent: null,
});

const report: RetentionReport = {
  definition: {
    label: 'Rétention parmi les comptes encore présents',
    population: 'Les comptes supprimés sont exclus.',
    cohort: 'Mois calendaire UTC de création du compte.',
    returnEvent: 'Création d’au moins une entrée de journal.',
    windows: {
      j7: { fromDayInclusive: 7, toDayExclusive: 8 },
      j30: { fromDayInclusive: 30, toDayExclusive: 31 },
    },
    minimumCohortSize: 5,
    maximumCohorts: 12,
  },
  j7: [
    hidden('2026-12', 'pending'),
    measured('2026-11', 7, 16, 43.8),
    measured('2026-10', 0, 12, 0),
    hidden('2026-09', 'suppressed'),
  ],
  j30: [
    hidden('2026-12', 'pending'),
    hidden('2026-11', 'pending'),
    measured('2026-10', 1, 12, 8.3),
    hidden('2026-09', 'suppressed'),
  ],
};

let answer: RetentionReport;
let calls: string[];

/** Les espaces insécables du français, remplacées par des espaces simples. */
const clean = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

beforeEach(() => {
  answer = report;
  calls = [];
  vi.stubGlobal('fetch', async (address: string) => {
    const { pathname } = new URL(address);
    calls.push(pathname);
    if (pathname.endsWith('/usage')) return Response.json({}, { status: 500 });
    return pathname.endsWith('/export')
      ? new Response('\uFEFFfenetre;cohorte\r\n')
      : Response.json(answer);
  });
  openSession({
    accessToken: 'acces',
    refreshToken: 'r',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role: 'privacy' },
  });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('chaque mois a ses taux et ses comptes, jamais 0 % pour une absence', async () => {
  render(<RetentionSection />);
  // L'intitulé de l'API, repris tel quel.
  const table = await screen.findByRole('table', {
    name: 'Rétention parmi les comptes encore présents',
  });
  const [, ...rows] = within(table).getAllByRole('row');
  const masked = 'Masqué : Trop peu de personnes concernées';
  const pending = 'En attente : Données encore incomplètes';
  expect(
    rows.map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => clean(cell.textContent)),
    ),
  ).toEqual([
    ['Décembre 2026', pending, pending],
    ['Novembre 2026', '43,8 % (7 comptes sur 16)', pending],
    ['Octobre 2026', '0 % (0 compte sur 12)', '8,3 % (1 compte sur 12)'],
    ['Septembre 2026', masked, masked],
  ]);
});

test('les cartes montrent le dernier mois mesurable, pas une moyenne', async () => {
  render(<RetentionSection />);
  const card = async (name: string) =>
    clean((await screen.findByRole('region', { name })).textContent);
  expect(await card('Après 7 jours')).toBe(
    'Après 7 jours43,8 % des comptes créés en novembre 2026Comptes revenus : 7 sur 16',
  );
  expect(await card('Après 30 jours')).toBe(
    'Après 30 jours8,3 % des comptes créés en octobre 2026Comptes revenus : 1 sur 12',
  );
});

test('sans mois mesurable, les cartes ne montrent aucun taux', async () => {
  answer = {
    ...report,
    j7: [hidden('2026-12', 'suppressed')],
    j30: [hidden('2026-12', 'pending')],
  };
  render(<RetentionSection />);
  for (const name of ['Après 7 jours', 'Après 30 jours']) {
    const card = await screen.findByRole('region', { name });
    expect(card.textContent).toBe(
      `${name}Aucun mois mesurable pour l'instant.`,
    );
  }
});

test('le calcul est expliqué, avec le seuil et les exclusions', async () => {
  render(<RetentionSection />);
  const section = await screen.findByRole('region', {
    name: 'Fidélité des utilisateurs',
  });
  await within(section).findByRole('table');
  const text = clean(section.textContent);
  expect(text).toMatch(/la part de ceux qui ont ajouté un récit le 7e jour/);
  expect(text).toMatch(/un récit ajouté la veille ou le lendemain n'entre pas/);
  expect(text).toMatch(/Les comptes supprimés sont exclus\./);
  expect(text).toMatch(/Masqué : moins de 5 comptes créés ce mois-là\./);
});

test("sans aucun compte, l'écran le dit", async () => {
  answer = { ...report, j7: [], j30: [] };
  render(<RetentionSection />);
  expect(
    await screen.findByText("Aucun compte créé pour l'instant."),
  ).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
});

test("l'export vient de l'API, seule à calculer le taux de tous les mois", async () => {
  Object.assign(URL, { createObjectURL: () => 'blob:export' });
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  render(<RetentionSection />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Exporter la fidélité (CSV)' }),
  );
  await waitFor(() => expect(names).toHaveLength(1));
  expect(calls).toEqual([
    '/v1/admin/privacy/retention',
    '/v1/admin/privacy/retention/export',
  ]);
  expect(names[0]).toMatch(/^fidelite-\d{4}-\d{2}-\d{2}\.csv$/);
});

test("un échec de l'usage laisse la fidélité visible", async () => {
  render(<UsagePage />);
  expect(await screen.findByRole('table')).toBeTruthy();
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /Le serveur a rencontré une erreur/,
  );
});
