import type { AdminRole } from '@/lib/api-types';
import { Badge, type BadgeTone } from './ui/badge';

const ROLES: Record<AdminRole, { label: string; tone: BadgeTone }> = {
  operations: { label: 'Opérations', tone: 'blue' },
  privacy: { label: 'Confidentialité', tone: 'green' },
  access_manager: { label: "Gestion d'accès", tone: 'purple' },
};

export function RoleBadge({ role }: { role: AdminRole }) {
  return <Badge tone={ROLES[role].tone}>{ROLES[role].label}</Badge>;
}
