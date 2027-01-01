import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { scale } from '@/app/(panel)/usage/_components/scale';
import { periodError } from '@/app/(panel)/usage/_components/usage-filters';
import { UsageSection } from '@/app/(panel)/usage/_components/usage-section';
import type { MetricStatus, UsageReport } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

// Comme Next.js, suit l'adresse, `pushState` compris.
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

const period = (
  periodStart: string,
  periodEnd: string,
  activity: [MetricStatus, number | null, number | null],
  stories: [MetricStatus, number | null],
): UsageReport['periods'][number] => ({
  periodStart,
  periodEnd,
  activity: {
    status: activity[0],
    entries: activity[1],
    activeUsers: activity[2],
  },
  stories: { status: stories[0], count: stories[1] },
});

const report: UsageReport = {
  definition: {
    granularity: 'week',
    timezone: 'UTC',
    activeUser: 'Compte ayant créé au moins une entrée de journal.',
    story: 'Restitution générée avec un récit.',
    population: 'Comptes actuellement présents.',
    minimumCohortSize: 5,
  },
  periods: [
    period(
      '2026-12-07',
      '2026-12-13',
      ['available', 1250, 15],
      ['available', 0],
    ),
    period(
      '2026-12-14',
      '2026-12-20',
      ['available', 80, 9],
      ['suppressed', null],
    ),
    period(
      '2026-12-21',
      '2026-12-27',
      ['suppressed', null, null],
      ['suppressed', null],
    ),
    period(
      '2026-12-28',
      '2027-01-03',
      ['pending', null, null],
      ['pending', null],
    ),
  ],
};

const CSV = '\uFEFFperiode_debut;entrees\r\n2026-12-07;1250\r\n';

let calls: { url: URL; token: string | null }[];
let exportFails: boolean;
let saved: { name: string; file: Blob }[];

/** Les espaces insécables du français, remplacées par des espaces simples. */
const clean = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

beforeEach(() => {
  calls = [];
  saved = [];
  exportFails = false;
  window.history.replaceState(null, '', '/usage');
  const pushState = window.history.pushState.bind(window.history);
  vi.spyOn(window.history, 'pushState').mockImplementation((...args) => {
    pushState(...args);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  vi.stubGlobal('fetch', async (address: string, request: RequestInit) => {
    const url = new URL(address);
    calls.push({
      url,
      token: new Headers(request.headers).get('Authorization'),
    });
    if (!url.pathname.endsWith('/export')) return Response.json(report);
    return exportFails
      ? Response.json({ message: 'Forbidden' }, { status: 403 })
      : new Response(CSV, { headers: { 'Content-Type': 'text/csv' } });
  });
  // jsdom ne sait pas télécharger : on note ce que recevrait le navigateur.
  let file: Blob;
  Object.assign(URL, {
    createObjectURL: (blob: Blob) => {
      file = blob;
      return 'blob:export';
    },
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, file });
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

const chart = (title: string) => screen.findByRole('region', { name: title });
const columns = (section: HTMLElement) =>
  [...section.querySelectorAll('[data-status]')] as HTMLElement[];

test('chaque graphique annonce sa dernière période terminée', async () => {
  render(<UsageSection />);
  // Celle en cours est en attente ; la précédente, masquée, est dite telle.
  expect(clean((await chart('Récits écrits')).textContent)).toMatch(
    /^Récits écritsMasqué : Trop peu de personnes concernées21–27 déc\. 2026/,
  );
});

test('survoler une colonne donne sa valeur et ses dates', async () => {
  render(<UsageSection />);
  const section = await chart('Récits écrits');
  fireEvent.mouseEnter(columns(section)[0]);
  expect(clean(section.textContent)).toMatch(
    /^Récits écrits1 2507–13 déc\. 2026/,
  );
});

test('un écart compare deux périodes visibles, jamais une valeur absente', async () => {
  render(<UsageSection />);
  const over = async (title: string, index: number) => {
    const section = await chart(title);
    fireEvent.mouseEnter(columns(section)[index]);
    return clean(section.textContent);
  };
  // De 1 250 à 80 récits, et de 15 à 9 utilisateurs.
  expect(await over('Récits écrits', 1)).toMatch(
    /-94 % par rapport à la semaine d'avant/,
  );
  expect(await over('Utilisateurs actifs', 1)).toMatch(/-40 %/);
  expect(await over('Récits écrits', 0)).not.toMatch(/par rapport/);
  expect(await over('Récits écrits', 2)).not.toMatch(/par rapport/);
  expect(await over('Restitutions générées', 1)).not.toMatch(/par rapport/);
});

test('une valeur absente laisse un trou, un zéro reste dessiné', async () => {
  render(<UsageSection />);
  const bars = (section: HTMLElement) =>
    columns(section).map(
      ({ dataset, firstElementChild }) =>
        (firstElementChild as HTMLElement)?.style.height ?? dataset.status,
    );
  expect(bars(await chart('Restitutions générées'))).toEqual([
    '0%',
    'suppressed',
    'suppressed',
    'pending',
  ]);
  expect(bars(await chart('Utilisateurs actifs'))).toEqual([
    '100%',
    '60%',
    'suppressed',
    'pending',
  ]);
});

test('le tableau reprend tout, sans jamais écrire zéro pour une absence', async () => {
  render(<UsageSection />);
  await screen.findByText('Voir les chiffres en tableau');
  const [, ...rows] = screen.getAllByRole('row', { hidden: true });
  const masked = 'Masqué : Trop peu de personnes concernées';
  const pending = 'En attente : Données encore incomplètes';
  expect(
    rows.map((row) =>
      within(row)
        .getAllByRole('cell', { hidden: true })
        .map((cell) => clean(cell.textContent)),
    ),
  ).toEqual([
    ['28 déc. 2026 – 3 janv. 2027', pending, pending, pending],
    ['21–27 déc. 2026', masked, masked, masked],
    ['14–20 déc. 2026', '80', '9', masked],
    ['7–13 déc. 2026', '1 250', '15', '0'],
  ]);
});

test("la définition d'un utilisateur actif est celle de l'API", async () => {
  render(<UsageSection />);
  const term = await screen.findByText('Utilisateur actif');
  expect(term.nextElementSibling?.textContent).toBe(
    report.definition.activeUser,
  );
  expect(screen.getByText(/^Moins de 5 personnes concernées\.$/)).toBeTruthy();
});

test('la période choisie part avec « Afficher », pas avant', async () => {
  render(<UsageSection />);
  await chart('Récits écrits');
  fireEvent.change(screen.getByLabelText('Vue'), { target: { value: 'day' } });
  fireEvent.change(screen.getByLabelText('Du'), {
    target: { value: '2026-12-01' },
  });
  fireEvent.change(screen.getByLabelText('Au'), {
    target: { value: '2026-12-20' },
  });
  expect(calls).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Afficher' }));
  await waitFor(() => expect(calls).toHaveLength(2));
  const query = '?granularity=day&from=2026-12-01&to=2026-12-20';
  expect(calls[1].url.search).toBe(query);
  expect(window.location.search).toBe(query);
});

test("une période trop longue est refusée sans appeler l'API", async () => {
  render(<UsageSection />);
  await chart('Récits écrits');
  fireEvent.change(screen.getByLabelText('Vue'), { target: { value: 'day' } });
  fireEvent.change(screen.getByLabelText('Du'), {
    target: { value: '2026-01-01' },
  });
  fireEvent.change(screen.getByLabelText('Au'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Afficher' }));
  expect(
    screen.getByText(
      'Période de 51 semaines : la vue par jour en montre 13 au plus.',
    ),
  ).toBeTruthy();
  expect(calls).toHaveLength(1);
});

test("les limites de période sont celles de l'API, en semaines entières", () => {
  const check = (granularity: 'day' | 'week', from: string, to = '') =>
    periodError({ granularity, from, to }, '2026-12-31');
  // Du lundi 5 octobre au dimanche 3 janvier : 13 semaines.
  expect(check('day', '2026-10-05', '2027-01-03')).toBeUndefined();
  expect(check('day', '2026-10-04', '2027-01-03')).toMatch(/14 semaines/);
  expect(check('day', '2026-10-04')).toMatch(/14 semaines/);
  expect(check('week', '2025-12-29', '2027-01-03')).toBeUndefined();
  expect(check('week', '2025-12-28', '2027-01-03')).toMatch(/54 semaines/);
  expect(check('week', '2026-12-20', '2026-12-01')).toMatch(/précéder/);
  expect(check('day', '', '2020-01-01')).toBeUndefined();
});

test("l'export porte sur la période affichée et garde ses accents", async () => {
  render(<UsageSection />);
  fireEvent.click(
    await screen.findByRole('button', { name: "Exporter l'usage (CSV)" }),
  );
  await waitFor(() => expect(saved).toHaveLength(1));
  expect(calls[1].url.pathname).toBe('/v1/admin/privacy/usage/export');
  expect(calls[1].url.search).toBe(
    '?granularity=week&from=2026-12-07&to=2027-01-03',
  );
  expect(calls[1].token).toBe('Bearer acces');
  expect(saved[0].name).toBe('usage-2026-12-07-2027-01-03.csv');
  // Le BOM, que `text()` aurait retiré : Excel s'en sert pour lire les accents.
  const bytes = new Uint8Array(await saved[0].file.arrayBuffer());
  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
});

test("un export refusé le dit, sans rien enregistrer ni cacher l'écran", async () => {
  exportFails = true;
  render(<UsageSection />);
  fireEvent.click(
    await screen.findByRole('button', { name: "Exporter l'usage (CSV)" }),
  );
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Vos droits ne permettent pas cette action.',
  );
  expect(saved).toEqual([]);
  expect(await chart('Récits écrits')).toBeTruthy();
});

test('les graduations sont rondes et couvrent la plus grande valeur', () => {
  expect(scale(0)).toEqual([0, 1]);
  expect(scale(3)).toEqual([0, 1, 2, 3]);
  expect(scale(14)).toEqual([0, 5, 10, 15]);
  expect(scale(1250)).toEqual([0, 500, 1000, 1500]);
});
