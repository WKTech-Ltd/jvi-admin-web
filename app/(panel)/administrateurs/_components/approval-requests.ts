import type {
  Account,
  AccountStatus,
  AdminRole,
  PendingAction,
} from '@/lib/api-types';
import { ROLES } from '@/lib/roles';
import {
  type AccountAction,
  changeRole,
  invite,
  reactivate,
  reactivationEffect,
  suspend,
  suspensionEffect,
} from './account-actions';

/** Une demande avec les noms, que l'API ne donne pas. */
export interface ApprovalRequest {
  id: string;
  label: string;
  target: { id?: string; name: string; email: string };
  /** Ce qui est demandé : un rôle ou un statut. */
  role?: AdminRole;
  status?: AccountStatus;
  authorId: string;
  author: string;
  createdAt: string;
  /** Les conséquences d'une approbation. */
  effect: string;
  /** L'action demandée, la même que si aucun accord n'était nécessaire. */
  change: AccountAction;
  /** Pourquoi l'API peut refuser d'approuver, en plus d'une demande déjà traitée. */
  conflict: string;
}

const CHANGED = 'ou le compte a changé entre-temps';
/** Retirer ses droits au dernier gestionnaire d'accès fermerait le panel. */
const CHANGED_OR_LAST =
  "le compte a changé entre-temps, ou c'est le dernier gestionnaire d'accès actif";
const SIGNED_OUT = 'Ses sessions se fermeront : il faudra se reconnecter.';

export function describeRequest(
  request: PendingAction,
  accounts: Account[],
): ApprovalRequest {
  const find = (id: string | null) =>
    accounts.find((account) => account.id === id);
  const common = {
    id: request.id,
    authorId: request.requestedBy,
    author: find(request.requestedBy)?.name ?? 'Compte inconnu',
    createdAt: request.createdAt,
  };

  if (request.type === 'invite_access_manager') {
    const target = { name: request.name ?? '', email: request.email ?? '' };
    const role = 'access_manager';
    return {
      ...common,
      label: 'Inviter',
      target,
      role,
      effect: `Un code partira à ${target.email}. Une fois son compte ouvert, « ${target.name} » aura tous les droits, y compris celui de gérer les comptes admin.`,
      change: invite({ ...target, role }),
      conflict: 'ou un compte admin utilise déjà cette adresse',
    };
  }

  const target = {
    id: request.targetAdminId ?? '',
    name: 'Compte inconnu',
    email: '',
    ...find(request.targetAdminId),
  };
  const { name } = target;
  if (request.requestedRole) {
    const role = request.requestedRole;
    const promoted = role === 'access_manager';
    return {
      ...common,
      label: 'Changer le rôle',
      target,
      role,
      effect: promoted
        ? `« ${name} » aura tous les droits, y compris celui de gérer les comptes admin. ${SIGNED_OUT}`
        : `« ${name} » ne pourra plus gérer les comptes admin et aura le rôle « ${ROLES[role].label} ». ${SIGNED_OUT}`,
      change: changeRole(target, role),
      conflict: promoted ? CHANGED : CHANGED_OR_LAST,
    };
  }

  const suspended = request.requestedStatus === 'suspended';
  return {
    ...common,
    label: suspended ? 'Suspendre' : 'Réactiver',
    target,
    status: suspended ? 'suspended' : 'active',
    effect: suspended ? suspensionEffect(name) : reactivationEffect(name),
    change: suspended ? suspend(target) : reactivate(target),
    conflict: suspended ? CHANGED_OR_LAST : CHANGED,
  };
}

const RESOLVED = 'Cette demande a déjà été traitée.';

export function approve({
  id,
  author,
  change,
  conflict,
}: ApprovalRequest): AccountAction {
  return {
    purpose: `approuver la demande de « ${author} »`,
    path: `/v1/admin/accounts/approvals/${id}/approve`,
    request: { method: 'POST' },
    done: `Demande approuvée. ${change.done}`,
    // L'API ne dit pas laquelle de ces raisons est la bonne.
    errors: {
      404: RESOLVED,
      409: `Approbation impossible : la demande a déjà été traitée, ${conflict}. Si elle est encore dans la liste, vous pouvez la rejeter.`,
    },
    unsent: change.unsent,
  };
}

export function reject({ id, author }: ApprovalRequest): AccountAction {
  return {
    purpose: `rejeter la demande de « ${author} »`,
    path: `/v1/admin/accounts/approvals/${id}/reject`,
    request: { method: 'POST' },
    done: `Demande de « ${author} » rejetée. Rien n'a changé.`,
    errors: { 409: RESOLVED },
  };
}
