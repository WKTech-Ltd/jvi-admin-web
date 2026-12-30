import type { AdminRole } from './api-types';

/** Nom de chaque rôle et ce qu'il permet, d'après `permissions.ts`. */
export const ROLES: Record<AdminRole, { label: string; description: string }> =
  {
    operations: {
      label: 'Opérations',
      description: "Suit la santé du service et le coût de l'IA.",
    },
    privacy: {
      label: 'Confidentialité',
      description:
        "Suit l'usage et la fidélité, et publie la politique de confidentialité.",
    },
    access_manager: {
      label: "Gestion d'accès",
      description:
        "A tous les droits : gère les comptes admin et lit le journal d'audit, en plus de ce que font les deux autres rôles.",
    },
  };
