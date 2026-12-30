import { STATUS_LABELS } from '@/lib/account-statuses';
import type { AdminRole, AuditAction, AuditEvent } from '@/lib/api-types';
import { ROLES } from '@/lib/roles';

// Des noms d'actions, sans dire si elles ont réussi : une autre colonne le dit.

const ACCOUNTS = {
  'account.invite': 'Invitation',
  'account.invite.resend': "Renvoi d'une invitation",
  'account.invite.email': "Envoi du courriel d'invitation",
  'account.invite.accept': 'Réponse à une invitation',
  'account.role.change': 'Changement de rôle',
  'account.status.change': 'Changement de statut',
  'account.change.request': 'Demande à approuver',
  'account.change.approve': "Approbation d'une demande",
  'account.change.reject': "Rejet d'une demande",
  'account.bootstrap': 'Création du premier compte',
  'account.bootstrap.renew': 'Nouveau code du premier compte',
};

const SIGN_IN = {
  'auth.password': 'Connexion : mot de passe',
  'auth.webauthn': 'Connexion : passkey',
  'auth.reauthentication': "Confirmation d'identité",
  'auth.enrollment': "Enregistrement d'une passkey",
  'auth.refresh.replay': "Réutilisation d'un ancien jeton",
  'password.change': 'Changement de mot de passe',
  'session.revoke': "Fermeture d'une session",
};

const PRIVACY = {
  'privacy.policy.publish': 'Publication de la politique',
  'view.privacy': 'Consultation des chiffres de confidentialité',
  'export.privacy': 'Export CSV',
};

const VIEWS = {
  'view.accounts': 'Consultation des administrateurs',
  'view.monitoring': 'Consultation de la santé du service',
  'view.ai-usage': 'Consultation des métriques IA',
  'audit.read': "Consultation de l'historique",
  'audit.verify': "Vérification de l'intégrité",
};

const REFUSALS = {
  'access.denied': 'Accès sans le rôle nécessaire',
  'access.mfa-required': 'Action sans passkey récente',
};

/** Les actions par famille, dans l'ordre du filtre. */
export const ACTION_GROUPS = {
  Comptes: ACCOUNTS,
  Connexion: SIGN_IN,
  Confidentialité: PRIVACY,
  Consultations: VIEWS,
  'Accès refusés': REFUSALS,
};

/** Le type refuse un oubli : une action ajoutée à l'API demande son nom ici. */
const ACTIONS: Record<AuditAction, string> = {
  ...ACCOUNTS,
  ...SIGN_IN,
  ...PRIVACY,
  ...VIEWS,
  ...REFUSALS,
};

/** Cherche un nom sans supposer qu'il existe : l'API a pu avancer sans nous. */
function find(names: Record<string, string>, key: string): string | undefined {
  return Object.hasOwn(names, key) ? names[key] : undefined;
}

/** Le nom de l'action, ou son code si elle est inconnue du panel. */
export function actionLabel(action: string): string {
  return find(ACTIONS, action) ?? action;
}

/** Les pages et rapports consultés, d'après `targetId`. */
const REPORTS = {
  accounts: 'Liste des comptes',
  approvals: 'Demandes à approuver',
  'admin-events': 'Historique',
  status: 'État du service',
  settings: 'Version en vigueur',
  'consent-policy': 'Versions de la politique',
  'encryption-status': 'Chiffrement',
  retention: 'Fidélité',
  usage: 'Usage',
};

/** Sur quoi l'action portait : un compte, un rapport, une version, une route. */
export function targetLabel(event: AuditEvent): string {
  const { targetType, targetId, targetName } = event;
  if (targetName) return targetName;
  if (!targetId) return '—';
  if (targetType === 'consent-policy') return `Version ${targetId}`;
  // Son identifiant n'apprend rien : l'auteur dit déjà de qui il s'agit.
  if (targetType === 'session') return 'Session';
  return find(REPORTS, targetId) ?? targetId;
}

/** Un rôle ou un statut par son nom ; une version telle quelle. */
export function valueLabel(value: string): string {
  return (
    find(STATUS_LABELS, value) ??
    (Object.hasOwn(ROLES, value) ? ROLES[value as AdminRole].label : value)
  );
}
