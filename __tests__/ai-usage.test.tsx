import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { availableMonths } from '@/app/(panel)/ia/_components/months';
import AiUsagePage from '@/app/(panel)/ia/page';
import type { AiUsageReport, AiUsageRow } from '@/lib/api-types';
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

const row = (fields: Partial<AiUsageRow>): AiUsageRow => ({
  usage: 'extraction',
  provider: 'anthropic',
  model: 'claude-sonnet-5-5',
  status: 'available',
  calls: 100,
  failures: 2,
  costEur: 20,
  unknownCostCalls: 0,
  inputTokens: 1000,
  outputTokens: 500,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  audioSeconds: 0,
  p50Ms: 900,
  p95Ms: 2100,
  ...fields,
});

const normal: AiUsageReport = {
  month: '2026-12',
  dataFrom: '2026-12-01T00:00:00.000Z',
  partiallyPurged: false,
  suppressed: false,
  currency: 'EUR',
  budgetEur: 65,
  spentEur: 40,
  overBudget: false,
  unknownCostCalls: 0,
  byUsage: [
    row({
      usage: 'transcription',
      provider: 'assemblyai',
      model: 'assemblyai-stt-3-7',
      costEur: 9.9,
    }),
    row({ costEur: 18 }),
    row({ usage: 'restitution', calls: 40, costEur: 12, p95Ms: 6200 }),
    row({
      usage: 'embeddings',
      provider: 'mistral',
      model: 'mistral-embed',
      costEur: 0.1,
    }),
  ],
  averages: {
    perEntry: { status: 'available', count: 90, costEur: 0.0123, excluded: 0 },
    perStory: { status: 'available', count: 40, costEur: 0.3, excluded: 0 },
    perDigest: { status: 'available', count: 0, costEur: null, excluded: 0 },
  },
  latency: {
    extraction: {
      status: 'available',
      thresholdMs: 3000,
      calls: 100,
      p50Ms: 900,
      p95Ms: 2100,
      overThreshold: 3,
    },
    restitution: {
      status: 'available',
      thresholdMs: 10000,
      calls: 40,
      p50Ms: 3500,
      p95Ms: 6200,
      overThreshold: 0,
    },
  },
  storage: { measures: 280 },
};

/** Ce que l'API laisse d'un mois où une seule personne a appelé l'IA. */
const masked: AiUsageReport = {
  ...normal,
  suppressed: true,
  unknownCostCalls: null,
  byUsage: normal.byUsage.map((usage) => ({
    ...usage,
    status: 'suppressed',
    calls: null,
    failures: null,
    costEur: null,
    unknownCostCalls: null,
  })),
  averages: {
    perEntry: {
      status: 'suppressed',
      count: null,
      costEur: null,
      excluded: null,
    },
    perStory: {
      status: 'suppressed',
      count: null,
      costEur: null,
      excluded: null,
    },
    // Aucun bilan : rien à masquer, mais aucun coût n'est détaillé non plus.
    perDigest: { status: 'available', count: 0, costEur: null, excluded: 0 },
  },
  latency: {
    extraction: {
      ...normal.latency.extraction,
      status: 'suppressed',
      calls: null,
      overThreshold: null,
    },
    restitution: {
      ...normal.latency.restitution,
      status: 'suppressed',
      calls: null,
      overThreshold: null,
    },
  },
};

let report: AiUsageReport;
/** Les mois demandés à l'API. */
let asked: (string | null)[];

/** `toLocaleString` et `Intl` mettent des espaces insécables. */
const clean = (text: string | null) => (text ?? '').replace(/\s+/g, ' ');
const card = async (name: string) =>
  clean((await screen.findByRole('region', { name })).textContent);
/** Chaque barre de la consommation, avec sa part. */
const shares = async () =>
  within(
    await screen.findByRole('region', { name: 'Consommation par service' }),
  )
    .getAllByRole('listitem')
    .map((bar) => clean(bar.textContent));
const rows = async (name: string) =>
  within(await screen.findByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((line) =>
      within(line)
        .getAllByRole('cell')
        .map((cell) => clean(cell.textContent)),
    );

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-31T10:00:00.000Z'),
    shouldAdvanceTime: true,
  });
  window.history.replaceState(null, '', '/ia');
  asked = [];
  vi.stubGlobal('fetch', async (address: string) => {
    const { pathname, searchParams } = new URL(address);
    if (!pathname.endsWith('/ai-usage')) return new Response('{}');
    asked.push(searchParams.get('month'));
    return new Response(JSON.stringify(report));
  });
  openSession({
    accessToken: 'acces',
    refreshToken: 'r',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role: 'operations' },
  });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function open(answer: AiUsageReport) {
  report = answer;
  render(<AiUsagePage />);
}

test('un mois normal : la dépense, le budget et les temps, sans alerte', async () => {
  open(normal);
  const spending = await card('Dépense du mois');
  // 40 € et 65 €, à 655,957 FCFA l'euro.
  expect(spending).toBe(
    'Dépense du mois26 238 FCFA sur 42 637 FCFA de budget' +
      '61,5 % du budget mensuel Dans le budget',
  );
  expect(await card('Analyse des récits')).toMatch(
    /^Analyse des récits2,1 sDans les temps.*pour 3 s visées.*0,9 s ou moins\.Appels de plus de 3 s : 3$/,
  );
  expect(await card('Restitutions')).toMatch(
    /6,2 sDans les temps.*10 s visées/,
  );
  expect(screen.queryByRole('alert')).toBeNull();
});

test('les coûts moyens gardent leurs petits montants', async () => {
  open(normal);
  expect(await card("Coût moyen d'un récit")).toBe(
    "Coût moyen d'un récit8,1 FCFARécits comptés : 90",
  );
  expect(await card("Coût moyen d'une restitution")).toBe(
    "Coût moyen d'une restitution197 FCFARestitutions comptées : 40",
  );
  expect(await card("Coût moyen d'un bilan")).toBe(
    "Coût moyen d'un bilanNon disponibleBilans comptés : 0",
  );
});

test('chaque service a sa part, du plus cher au moins cher', async () => {
  open(normal);
  expect(await shares()).toEqual([
    '75 % Claude (Anthropic)',
    '24,8 % AssemblyAI',
    '0,3 % Mistral',
  ]);
  expect(await rows('Détail par service')).toEqual([
    [
      'Claude (Anthropic)Analyse des récits, Restitutions',
      '140',
      '19 679 FCFA',
      '75 %',
    ],
    ['AssemblyAITranscription', '100', '6 494 FCFA', '24,8 %'],
    ['MistralIndexation des récits', '100', '66 FCFA', '0,3 %'],
  ]);
  expect((await rows('Détail par usage'))[2]).toEqual([
    'RestitutionsClaude (Anthropic) · claude-sonnet-5-5',
    '40',
    '2',
    '7 871 FCFA',
    '0,9 s',
    '6,2 s',
  ]);
});

test('un budget ou un temps dépassé alerte avant tout le reste', async () => {
  open({
    ...normal,
    spentEur: 70,
    overBudget: true,
    latency: {
      ...normal.latency,
      extraction: { ...normal.latency.extraction, p95Ms: 4000 },
    },
  });
  const alert = await screen.findByRole('alert');
  expect(clean(alert.textContent)).toBe(
    'Budget dépassé : 45 917 FCFA dépensés, pour 42 637 FCFA prévus.' +
      "Analyse des récits trop lente : 95 % des appels durent jusqu'à 4 s, pour 3 s visées.",
  );
  const spending = screen.getByRole('region', { name: 'Dépense du mois' });
  expect(
    alert.compareDocumentPosition(spending) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(await card('Dépense du mois')).toMatch(/107,7 %.*Budget dépassé/);
  expect(await card('Analyse des récits')).toMatch(/Trop lent/);
  expect(await card('Restitutions')).toMatch(/Dans les temps/);
});

test('un temps égal au seuil n’est pas un dépassement', async () => {
  open({
    ...normal,
    latency: {
      ...normal.latency,
      extraction: { ...normal.latency.extraction, p95Ms: 3000 },
    },
  });
  expect(await card('Analyse des récits')).toMatch(/Dans les temps/);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('un coût inconnu est signalé, jamais compté comme zéro', async () => {
  open({
    ...normal,
    unknownCostCalls: 112,
    byUsage: [
      row({ unknownCostCalls: 12 }),
      row({
        provider: 'groq',
        model: 'autre',
        costEur: null,
        unknownCostCalls: 100,
      }),
    ],
    averages: {
      ...normal.averages,
      perEntry: {
        status: 'available',
        count: 80,
        costEur: 0.01,
        excluded: 10,
      },
    },
  });
  expect(await card('Dépense du mois')).toMatch(
    /Dans le budget, hors coûts inconnus.*absents du total : 112\. La dépense réelle est plus élevée\./,
  );
  expect(await card("Coût moyen d'un récit")).toMatch(
    /Récits comptés : 80Écartés, car leur coût est inconnu : 10/,
  );
  const [claude, groq] = await rows('Détail par service');
  expect(claude[2]).toBe('13 119 FCFAAppels au coût inconnu : 12');
  expect(groq.slice(2)).toEqual([
    'Non disponibleAppels au coût inconnu : 100',
    '—',
  ]);
});

test('masqué, l’écran garde le total, le budget et les temps', async () => {
  open(masked);
  const spending = await card('Dépense du mois');
  expect(spending).toMatch(/26 238 FCFA sur 42 637 FCFA.*61,5 %/);
  expect(spending).toMatch(/coût inconnu est masqué/);
  expect(await card('Analyse des récits')).toMatch(
    /2,1 s.*Dans les temps.*Masqué/,
  );
  screen.getByText(/certains chiffres concernent trop peu de personnes/);
  for (const what of ['un récit', 'une restitution', 'un bilan']) {
    expect(await card(`Coût moyen d'${what}`)).not.toMatch(
      /FCFA|Non disponible/,
    );
  }
  expect(await card('Consommation par service')).toMatch(/Parts masquées/);

  for (const line of await rows('Détail par service')) {
    expect(line.slice(1)).toEqual([
      expect.stringMatching(/^Masqué/),
      expect.stringMatching(/^Masqué/),
      '—',
    ]);
  }
  const [transcription] = await rows('Détail par usage');
  expect(transcription.slice(-2)).toEqual(['0,9 s', '2,1 s']);
});

test('un mois en partie effacé n’a ni total ni verdict sur le budget', async () => {
  window.history.replaceState(null, '', '/ia?month=2026-10');
  open({
    ...normal,
    month: '2026-10',
    dataFrom: '2026-10-02T10:00:00.000Z',
    partiallyPurged: true,
    spentEur: null,
    overBudget: null,
  });
  await screen.findByText(/Mois en partie effacé : .* 2 oct\. 2026/);
  const spending = await card('Dépense du mois');
  expect(spending).toMatch(/Pas de total.*Budget prévu : 42 637 FCFA/);
  expect(spending).not.toMatch(/Dans le budget|dépassé|%/);
  expect(asked).toEqual(['2026-10']);
});

test('un mois sans aucun appel le dit, sans tableau vide', async () => {
  const none = { calls: 0, p50Ms: null, p95Ms: null, overThreshold: 0 };
  open({
    ...normal,
    spentEur: 0,
    byUsage: [],
    latency: {
      extraction: { ...normal.latency.extraction, ...none },
      restitution: { ...normal.latency.restitution, ...none },
    },
  });
  await screen.findByText("Aucun appel à l'IA sur ce mois.");
  expect(await card('Restitutions')).toBe(
    'RestitutionsAucun appel sur ce mois.',
  );
  expect(screen.queryByRole('table')).toBeNull();
});

test('le choix du mois relit l’API et reste dans l’adresse', async () => {
  open(normal);
  const select = await screen.findByLabelText('Mois');
  expect(
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual([
    'Décembre 2026 (en cours)',
    'Novembre 2026',
    'Octobre 2026 (en partie effacé)',
  ]);
  fireEvent.change(select, { target: { value: '2026-11' } });
  expect(window.location.search).toBe('?month=2026-11');
  // Next.js suit `pushState` ; ici, le retour d'un événement le remplace.
  fireEvent.popState(window);
  await vi.waitFor(() => expect(asked).toEqual(['2026-12', '2026-11']));
});

test.each(['2026-09', '2027-01', 'janvier'])(
  'un mois refusé par l’API (%s) laisse le mois en cours',
  async (month) => {
    window.history.replaceState(null, '', `/ia?month=${month}`);
    open(normal);
    await card('Dépense du mois');
    expect(asked).toEqual(['2026-12']);
  },
);

test('les mois proposés suivent les 90 jours gardés, en UTC', () => {
  const months = (now: string) =>
    availableMonths(new Date(now)).map(({ value, state }) => [value, state]);
  expect(months('2027-01-01T00:00:00.000Z')).toEqual([
    ['2027-01', 'current'],
    ['2026-12', 'complete'],
    ['2026-11', 'complete'],
    ['2026-10', 'purged'],
  ]);
  // Il y a 90 jours pile, le 1er octobre commençait : septembre est effacé.
  expect(months('2026-12-30T00:00:00.000Z').at(-1)).toEqual([
    '2026-10',
    'complete',
  ]);
});
