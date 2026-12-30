import type { AdminRole } from './api-types';
import { type AdminPermission, hasPermissions } from './permissions';

interface Screen {
  path: string;
  title: string;
  /** Celles de toutes les routes que l'écran appelle à l'ouverture. */
  permissions: readonly AdminPermission[];
}

/** Les écrans du panel, dans l'ordre du menu. */
export const SCREENS = [
  {
    path: '/administrateurs',
    title: 'Administrateurs',
    permissions: ['admin-accounts:manage'],
  },
  {
    path: '/audit',
    title: "Journal d'audit",
    permissions: ['audit:read'],
  },
  {
    path: '/confidentialite',
    title: 'Confidentialité',
    permissions: ['privacy-metrics:read', 'privacy-settings:read'],
  },
  {
    path: '/sante',
    title: 'Santé du service',
    permissions: ['infrastructure:read'],
  },
  {
    path: '/ia',
    title: 'Métriques IA',
    permissions: ['infrastructure:read'],
  },
  {
    path: '/usage',
    title: 'Usage et fidélité',
    permissions: ['usage-metrics:read', 'privacy-metrics:read'],
  },
] as const satisfies readonly Screen[];

export type ScreenPath = (typeof SCREENS)[number]['path'];

/** Les écrans que le rôle peut ouvrir, dans l'ordre du menu. */
export function allowedScreens(role: AdminRole) {
  return SCREENS.filter((screen) => hasPermissions(role, screen.permissions));
}

/** Le premier écran que le rôle peut ouvrir. */
export function homePath(role: AdminRole): ScreenPath {
  return allowedScreens(role)[0].path;
}
