import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';

/**
 * Réponses de l'API d'administration, recopiées du backend (branche `develop`).
 * Rien ne les vérifie à l'exécution : les mettre à jour quand l'API change.
 *
 * Les dates sont des chaînes ISO 8601 en UTC. Une valeur `null` est absente ou
 * masquée, jamais zéro.
 */

export type AdminRole = 'operations' | 'privacy' | 'access_manager';

export type AccountStatus = 'invited' | 'active' | 'suspended';

/** `suppressed` : trop peu de personnes. `pending` : pas encore complet. */
export type MetricStatus = 'available' | 'suppressed' | 'pending';

interface Page {
  total: number;
  page: number;
  limit: number;
}

// Connexion : /v1/admin/auth

/** `POST enrollment/options` : enregistrer une première passkey. */
export interface PasskeyCreation {
  challengeId: string;
  options: PublicKeyCredentialCreationOptionsJSON;
}

/** `POST login/password` et `POST reauthentication/options`. */
export interface PasskeyRequest {
  challengeId: string;
  options: PublicKeyCredentialRequestOptionsJSON;
}

/** `POST refresh` : le jeton de renouvellement précédent ne vaut plus rien. */
export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

/** `POST login/webauthn`. */
export interface Session extends Tokens {
  admin: { id: string; email: string; name: string; role: AdminRole };
}

/** `POST reauthentication/verify`. */
export interface Reauthentication {
  reauthenticated: boolean;
  expiresInSeconds: number;
}

// Comptes : /v1/admin/accounts

export interface Account {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  status: AccountStatus;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

/** `GET /`. */
export interface AccountsPage extends Page {
  accounts: Account[];
}

/**
 * Invitation, changement de rôle ou de statut. Avec `approval_required`, rien
 * n'a encore changé : un autre gestionnaire d'accès doit approuver.
 */
export type AccountChange =
  | { status: 'invited' | 'updated' }
  | { status: 'approval_required'; actionId: string };

export interface PendingAction {
  id: string;
  type:
    | 'invite_access_manager'
    | 'change_access_manager_role'
    | 'change_access_manager_status';
  /** Identifiant du compte qui a fait la demande. */
  requestedBy: string;
  targetAdminId: string | null;
  email: string | null;
  name: string | null;
  requestedRole: AdminRole | null;
  requestedStatus: AccountStatus | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
}

/** `GET approvals`. */
export interface PendingActionsPage extends Page {
  actions: PendingAction[];
}

/** `POST approvals/:id/approve` et `POST approvals/:id/reject`. */
export type Decision =
  { status: 'approved'; invitationSent?: boolean } | { status: 'rejected' };

// Historique : /v1/admin/audit

export type AuditAction =
  | 'access.denied'
  | 'access.mfa-required'
  | 'auth.password'
  | 'auth.webauthn'
  | 'auth.reauthentication'
  | 'auth.enrollment'
  | 'auth.refresh.replay'
  | 'password.change'
  | 'session.revoke'
  | 'view.monitoring'
  | 'view.privacy'
  | 'view.ai-usage'
  | 'export.privacy'
  | 'privacy.policy.publish'
  | 'audit.read'
  | 'audit.verify'
  | 'view.accounts'
  | 'account.bootstrap'
  | 'account.bootstrap.renew'
  | 'account.invite'
  | 'account.invite.resend'
  | 'account.invite.accept'
  | 'account.invite.email'
  | 'account.role.change'
  | 'account.status.change'
  | 'account.change.request'
  | 'account.change.approve'
  | 'account.change.reject';

export interface AuditEvent {
  id: string;
  /** `null` si l'auteur n'est pas identifié. */
  actorAdminId: string | null;
  actorName: string | null;
  action: AuditAction;
  outcome: 'success' | 'failure';
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  /** Rôle, statut ou version, avant et après. */
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
}

/** `GET events`. */
export interface AuditEventsPage extends Page {
  events: AuditEvent[];
}

export type AuditAnomaly =
  | { type: 'modified'; eventId: string; seq: number; createdAt: string }
  | { type: 'missing'; fromSeq: number; toSeq: number }
  | { type: 'unsigned'; eventId: string; createdAt: string }
  | { type: 'chain_altered'; at: string };

/** `GET integrity`. */
export interface AuditIntegrity {
  /** `incomplete` : rien d'anormal, mais tout n'a pas pu être vérifié. */
  status: 'intact' | 'incomplete' | 'altered';
  protectedSince: string;
  checkedEvents: number;
  unverifiableEvents: number;
  anomalyCount: number;
  anomalies: AuditAnomaly[];
}

// Confidentialité : /v1/admin/privacy

/** `GET settings`. */
export interface PrivacySettings {
  consentPolicyVersion: string;
}

/** `POST consent-policy`. */
export interface ConsentPolicy {
  version: string;
  /** `null`, comme `changes`, pour la 1.0. */
  publishedAt: string | null;
  changes: { fr: string; en: string } | null;
}

/** `GET consent-policy` : la première version est en vigueur. */
export interface ConsentPolicyHistory {
  versions: (ConsentPolicy & {
    /** Vrai si elle a redemandé l'accord de chacun. */
    asksConsent: boolean;
  })[];
}

/** `GET encryption-status`. */
export interface EncryptionStatus {
  entries: number;
  fields: Record<
    | 'title'
    | 'aiTitle'
    | 'content'
    | 'mood'
    | 'tags'
    | 'emotion'
    | 'pendingExpenses',
    { encrypted: number; clear: number }
  >;
  usersWithKey: number;
}

/** `GET usage`. */
export interface UsageReport {
  definition: {
    granularity: 'day' | 'week';
    timezone: string;
    activeUser: string;
    story: string;
    population: string;
    minimumCohortSize: number;
  };
  periods: {
    periodStart: string;
    periodEnd: string;
    activity: {
      status: MetricStatus;
      entries: number | null;
      activeUsers: number | null;
    };
    stories: { status: MetricStatus; count: number | null };
  }[];
}

export interface RetentionMetric {
  /** Mois de création des comptes. */
  cohortMonth: string;
  status: MetricStatus;
  eligibleAccounts: number | null;
  returnedAccounts: number | null;
  retentionRatePercent: number | null;
}

interface RetentionWindow {
  fromDayInclusive: number;
  toDayExclusive: number;
}

/** `GET retention`. */
export interface RetentionReport {
  definition: {
    label: string;
    population: string;
    cohort: string;
    returnEvent: string;
    windows: { j7: RetentionWindow; j30: RetentionWindow };
    minimumCohortSize: number;
    maximumCohorts: number;
  };
  j7: RetentionMetric[];
  j30: RetentionMetric[];
}

// Infrastructure : /v1/admin/monitoring et /v1/admin/ai-usage

export type HealthStatus = 'up' | 'down';

export interface QueueHealth {
  status: HealthStatus;
  waiting: number;
  active: number;
  completed: number;
  /** Échecs des 15 dernières minutes. */
  failed: number;
  delayed: number;
}

/** `GET monitoring/status`. */
export interface MonitoringStatus {
  dependencies: { neo4j: HealthStatus; redis: HealthStatus };
  queues: Record<
    | 'transcription'
    | 'emotion'
    | 'expense'
    | 'story'
    | 'notification'
    | 'embedding'
    | 'transaction',
    QueueHealth
  >;
  modules: Record<
    | 'transcription'
    | 'emotion'
    | 'expense'
    | 'embedding'
    | 'dialogue'
    | 'story'
    | 'notification'
    | 'mail',
    HealthStatus
  >;
}

export interface AiUsageRow {
  usage:
    | 'transcription'
    | 'extraction'
    | 'restitution'
    | 'bilan'
    | 'dialogue'
    | 'embeddings';
  provider: string;
  model: string;
  status: MetricStatus;
  calls: number | null;
  failures: number | null;
  costEur: number | null;
  unknownCostCalls: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  cacheWriteTokens: number | null;
  audioSeconds: number | null;
  p50Ms: number;
  p95Ms: number;
}

export interface AiAverageCost {
  status: MetricStatus;
  count: number | null;
  costEur: number | null;
  /** Écartés de la moyenne : au moins un de leurs coûts est inconnu. */
  excluded: number | null;
}

export interface AiLatency {
  status: MetricStatus;
  thresholdMs: number;
  calls: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
  overThreshold: number | null;
}

/** `GET ai-usage`. */
export interface AiUsageReport {
  month: string;
  /** Début réel des chiffres, après le 1er si `partiallyPurged`. */
  dataFrom: string;
  partiallyPurged: boolean;
  /** Vrai si une valeur est masquée : les coûts ne sont plus détaillés. */
  suppressed: boolean;
  currency: string;
  budgetEur: number;
  spentEur: number | null;
  overBudget: boolean | null;
  /** Appels au coût inconnu, absents de `spentEur`. */
  unknownCostCalls: number | null;
  byUsage: AiUsageRow[];
  averages: Record<'perEntry' | 'perStory' | 'perDigest', AiAverageCost>;
  latency: Record<'extraction' | 'restitution', AiLatency>;
  storage: { measures: number };
}
