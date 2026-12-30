import type { AdminRole } from '@/lib/api-types';
import { ROLES } from '@/lib/roles';
import { Badge, type BadgeTone } from './ui/badge';

const TONES: Record<AdminRole, BadgeTone> = {
  operations: 'blue',
  privacy: 'green',
  access_manager: 'purple',
};

export function RoleBadge({ role }: { role: AdminRole }) {
  return <Badge tone={TONES[role]}>{ROLES[role].label}</Badge>;
}
