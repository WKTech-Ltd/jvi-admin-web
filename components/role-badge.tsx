import { Badge, type BadgeTone } from './ui/badge';

/** Rôles définis par l'API d'administration. */
export type AdminRole = 'operations' | 'privacy' | 'access_manager';

const ROLES: Record<AdminRole, { label: string; tone: BadgeTone }> = {
  operations: { label: 'Opérations', tone: 'blue' },
  privacy: { label: 'Confidentialité', tone: 'green' },
  access_manager: { label: 'Gestion des accès', tone: 'purple' },
};

export function RoleBadge({ role }: { role: AdminRole }) {
  return <Badge tone={ROLES[role].tone}>{ROLES[role].label}</Badge>;
}
