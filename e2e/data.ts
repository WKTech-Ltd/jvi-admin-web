import type {
  Account,
  AccountsPage,
  AiLatency,
  AiUsageReport,
  AiUsageRow,
  AuditEventsPage,
  AuditIntegrity,
  ConsentPolicyHistory,
  EncryptionStatus,
  MonitoringStatus,
  PasskeyCreation,
  PendingActionsPage,
  QueueHealth,
  RetentionReport,
  UsageReport,
} from '@/lib/api-types';

/** Données inventées, avec des valeurs masquées, en attente ou en panne. */

const account = (name: string, fields: Partial<Account> = {}): Account => ({
  id: name.toLowerCase(),
  email: `${name.toLowerCase()}@exemple.fr`,
  name,
  role: 'operations',
  status: 'active',
  mfaEnabled: true,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  lastLoginAt: '2026-12-29T08:00:00.000Z',
  ...fields,
});

/** Le compte connecté pendant les tests. */
export const ME = account('Afi', { role: 'access_manager' });
const AWA = account('Awa');

export const PASSKEY_CREATION: PasskeyCreation = {
  challengeId: 'demande',
  options: {
    challenge: 'AAAA',
    rp: { id: 'localhost', name: 'JVI Administration' },
    user: { id: 'YTE', name: ME.email, displayName: ME.name },
    pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'required',
    },
  },
};

export const accountsPage = (awa: Partial<Account> = {}): AccountsPage => ({
  accounts: [
    ME,
    { ...AWA, ...awa },
    account('Bio', { role: 'access_manager' }),
    account('Codjo', { role: 'privacy', status: 'suspended' }),
    account('Dossi', {
      status: 'invited',
      mfaEnabled: false,
      lastLoginAt: null,
    }),
  ],
  total: 5,
  page: 1,
  limit: 10,
});

const request = {
  type: 'change_access_manager_status',
  requestedBy: 'bio',
  targetAdminId: 'codjo',
  email: null,
  name: null,
  requestedRole: null,
  requestedStatus: 'active',
  status: 'pending',
  createdAt: '2026-12-30T12:00:00.000Z',
  resolvedBy: null,
  resolvedAt: null,
} as const;
const approvals: PendingActionsPage = {
  actions: [
    { ...request, id: 'd1' },
    { ...request, id: 'd2', requestedBy: 'afi' },
  ],
  total: 2,
  page: 1,
  limit: 100,
};

const event = {
  actorAdminId: 'afi',
  actorName: 'Afi',
  targetType: 'admin',
  targetId: 'awa',
  targetName: 'Awa',
  previousValue: null,
  newValue: null,
  createdAt: '2026-12-29T12:00:00.000Z',
} as const;
const auditEvents: AuditEventsPage = {
  events: [
    {
      ...event,
      id: 'e1',
      action: 'account.role.change',
      outcome: 'success',
      previousValue: 'privacy',
      newValue: 'operations',
    },
    {
      ...event,
      id: 'e2',
      action: 'auth.password',
      outcome: 'failure',
      actorAdminId: null,
      actorName: null,
    },
  ],
  total: 45,
  page: 1,
  limit: 20,
};

const integrity: AuditIntegrity = {
  status: 'intact',
  protectedSince: '2026-12-01T12:00:00.000Z',
  checkedEvents: 45,
  unverifiableEvents: 0,
  anomalyCount: 0,
  anomalies: [],
};

const encryption: EncryptionStatus = {
  entries: 10,
  usersWithKey: 3,
  fields: {
    title: { encrypted: 10, clear: 0 },
    aiTitle: { encrypted: 9, clear: 1 },
    content: { encrypted: 10, clear: 0 },
    mood: { encrypted: 10, clear: 0 },
    tags: { encrypted: 10, clear: 0 },
    emotion: { encrypted: 10, clear: 0 },
    pendingExpenses: { encrypted: 0, clear: 0 },
  },
};

export const FIRST_POLICY: ConsentPolicyHistory['versions'][number] = {
  version: '1.0',
  publishedAt: null,
  changes: null,
  asksConsent: true,
};
const policies: ConsentPolicyHistory = { versions: [FIRST_POLICY] };

const idle: QueueHealth = {
  status: 'up',
  waiting: 0,
  active: 0,
  completed: 12,
  failed: 0,
  delayed: 0,
};
const monitoring: MonitoringStatus = {
  dependencies: { neo4j: 'up', redis: 'up' },
  queues: {
    transcription: idle,
    emotion: idle,
    expense: idle,
    story: { ...idle, status: 'down', waiting: 1250, failed: 14 },
    notification: { ...idle, status: 'down' },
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
    mail: 'down',
  },
};

const row: AiUsageRow = {
  usage: 'extraction',
  provider: 'fournisseur',
  model: 'modele-a',
  status: 'available',
  calls: 1240,
  failures: 8,
  costEur: 31.2,
  unknownCostCalls: 14,
  inputTokens: 1000,
  outputTokens: 100,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  audioSeconds: 0,
  p50Ms: 1400,
  p95Ms: 4120,
};
const latency: AiLatency = {
  status: 'available',
  thresholdMs: 3000,
  calls: 1240,
  p50Ms: 1400,
  p95Ms: 4120,
  overThreshold: 143,
};
const average = {
  status: 'available',
  count: 620,
  costEur: 0.06,
  excluded: 2,
} as const;
const aiUsage: AiUsageReport = {
  month: '2026-12',
  dataFrom: '2026-12-01T00:00:00.000Z',
  partiallyPurged: false,
  suppressed: false,
  currency: 'EUR',
  budgetEur: 65,
  spentEur: 71.4,
  overBudget: true,
  unknownCostCalls: 14,
  byUsage: [
    row,
    {
      ...row,
      usage: 'transcription',
      provider: 'fournisseur-b',
      model: 'modele-b',
      costEur: 12,
      p95Ms: 900,
    },
    {
      ...row,
      usage: 'embeddings',
      provider: 'fournisseur-c',
      model: 'modele-c',
      costEur: 4,
      p95Ms: 300,
    },
  ],
  averages: { perEntry: average, perStory: average, perDigest: average },
  latency: { extraction: latency, restitution: { ...latency, p95Ms: 2000 } },
  storage: { measures: 2735 },
};

const usage: UsageReport = {
  definition: {
    granularity: 'week',
    timezone: 'UTC',
    activeUser: 'Compte ayant créé au moins une entrée pendant la période.',
    story: 'Restitution générée avec un récit.',
    population: 'Comptes actuellement présents.',
    minimumCohortSize: 5,
  },
  periods: [
    {
      periodStart: '2026-11-30',
      periodEnd: '2026-12-06',
      activity: { status: 'suppressed', entries: null, activeUsers: null },
      stories: { status: 'suppressed', count: null },
    },
    {
      periodStart: '2026-12-07',
      periodEnd: '2026-12-13',
      activity: { status: 'available', entries: 80, activeUsers: 12 },
      stories: { status: 'available', count: 0 },
    },
    {
      periodStart: '2026-12-14',
      periodEnd: '2026-12-20',
      activity: { status: 'available', entries: 96, activeUsers: 9 },
      stories: { status: 'available', count: 4 },
    },
    {
      periodStart: '2026-12-21',
      periodEnd: '2026-12-27',
      activity: { status: 'pending', entries: null, activeUsers: null },
      stories: { status: 'pending', count: null },
    },
  ],
};

const cohort = {
  cohortMonth: '2026-11',
  status: 'available',
  eligibleAccounts: 20,
  returnedAccounts: 9,
  retentionRatePercent: 45,
} as const;
const masked = {
  cohortMonth: '2026-10',
  status: 'suppressed',
  eligibleAccounts: null,
  returnedAccounts: null,
  retentionRatePercent: null,
} as const;
const retention: RetentionReport = {
  definition: {
    label: 'Rétention parmi les comptes encore présents',
    population: 'Comptes actuellement présents.',
    cohort: 'Mois de création du compte.',
    returnEvent: 'Création d’au moins une entrée.',
    windows: {
      j7: { fromDayInclusive: 7, toDayExclusive: 8 },
      j30: { fromDayInclusive: 30, toDayExclusive: 31 },
    },
    minimumCohortSize: 5,
    maximumCohorts: 12,
  },
  j7: [cohort, masked],
  j30: [{ ...masked, cohortMonth: '2026-11', status: 'pending' }, masked],
};

/** Ce que chaque écran lit à l'ouverture, ou sur un clic. */
export const READS = {
  '/v1/admin/accounts': accountsPage(),
  '/v1/admin/accounts/approvals': approvals,
  '/v1/admin/audit/events': auditEvents,
  '/v1/admin/audit/integrity': integrity,
  '/v1/admin/privacy/encryption-status': encryption,
  '/v1/admin/privacy/consent-policy': policies,
  '/v1/admin/privacy/usage': usage,
  '/v1/admin/privacy/retention': retention,
  '/v1/admin/monitoring/status': monitoring,
  '/v1/admin/ai-usage': aiUsage,
};
