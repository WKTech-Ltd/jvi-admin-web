import type { AdminRole } from './api-types';

/**
 * Premier écran que le rôle a le droit d'ouvrir, juste après la connexion.
 * L'API reste seule à autoriser ou refuser les données.
 */
export const HOME_PATHS: Record<AdminRole, string> = {
  operations: '/sante',
  privacy: '/confidentialite',
  access_manager: '/administrateurs',
};
