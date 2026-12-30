import type { AdminRole } from './api-types';

const PERMISSIONS = [
  'infrastructure:read',
  'privacy-metrics:read',
  'privacy-settings:read',
  'privacy-policy:publish',
  'usage-metrics:read',
  'admin-accounts:manage',
  'audit:read',
] as const;

export type AdminPermission = (typeof PERMISSIONS)[number];

/**
 * Recopiée de `ADMIN_ROLE_PERMISSIONS` du backend : la mettre à jour avec lui.
 *
 * Elle évite de proposer un écran que l'API refuserait. Elle ne protège rien :
 * c'est l'API qui autorise ou refuse.
 */
const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  operations: ['infrastructure:read'],
  privacy: [
    'privacy-metrics:read',
    'privacy-settings:read',
    'privacy-policy:publish',
    'usage-metrics:read',
  ],
  access_manager: PERMISSIONS,
};

/** Vrai si le rôle a toutes les permissions demandées. */
export function hasPermissions(
  role: AdminRole,
  required: readonly AdminPermission[],
): boolean {
  return required.every((permission) =>
    ROLE_PERMISSIONS[role].includes(permission),
  );
}
