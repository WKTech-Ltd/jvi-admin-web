import type { ApiPath, ApiRequest } from '@/lib/api';
import type { AdminRole } from '@/lib/api-types';

/** Une action sur un compte : la requête et les textes qui l'accompagnent. */
export interface AccountAction {
  /** À l'infinitif, pour la fenêtre qui redemande la passkey. */
  purpose: string;
  path: ApiPath;
  request: Pick<ApiRequest, 'method' | 'body'>;
  /** Ce que l'admin lit une fois l'action faite. */
  done: string;
  /** Messages plus précis que ceux de `lib/api.ts`, par statut HTTP. */
  errors?: Partial<Record<number, string>>;
  /**
   * Si l'API répond 503, l'action est faite mais le courriel n'est pas parti.
   * La refaire échouerait : fermer la modale et dire quoi faire à la place.
   */
  unsent?: string;
}

export interface Invitation {
  email: string;
  name: string;
  role: AdminRole;
}

export function invite(invitation: Invitation): AccountAction {
  const { email } = invitation;
  return {
    purpose: `inviter ${email}`,
    path: '/v1/admin/accounts/invitations',
    request: { method: 'POST', body: invitation },
    done: `Invitation envoyée à ${email}. Son code est valable 30 minutes.`,
    errors: { 409: 'Un compte admin utilise déjà cette adresse.' },
    unsent: `Le courriel pour ${email} n'est pas parti. Si ce compte est dans la liste, ne l'invitez pas à nouveau : utilisez « Renvoyer l'invitation » sur sa ligne.`,
  };
}
