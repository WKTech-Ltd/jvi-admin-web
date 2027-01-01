import { Badge, type BadgeTone } from '@/components/ui/badge';
import { STATUS_LABELS } from '@/lib/account-statuses';
import type { AccountStatus } from '@/lib/api-types';

const TONES: Record<AccountStatus, BadgeTone> = {
  invited: 'neutral',
  active: 'success',
  suspended: 'danger',
};

export function StatusBadge({ status }: { status: AccountStatus }) {
  return <Badge tone={TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
