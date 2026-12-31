import type {
  Account,
  AccountStatus,
  AdminRole,
  PendingAction,
} from '@/lib/api-types';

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
}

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
    };
  }

  const target = {
    id: request.targetAdminId ?? '',
    name: 'Compte inconnu',
    email: '',
    ...find(request.targetAdminId),
  };
  if (request.requestedRole) {
    const role = request.requestedRole;
    return {
      ...common,
      label: 'Changer le rôle',
      target,
      role,
    };
  }

  const suspended = request.requestedStatus === 'suspended';
  return {
    ...common,
    label: suspended ? 'Suspendre' : 'Réactiver',
    target,
    status: suspended ? 'suspended' : 'active',
  };
}
