import type { AccountStatus } from './api-types';

export const STATUS_LABELS: Record<AccountStatus, string> = {
  invited: 'Invitation envoyée',
  active: 'Actif',
  suspended: 'Suspendu',
};
