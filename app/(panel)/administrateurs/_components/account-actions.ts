import type { ApiPath, ApiRequest } from '@/lib/api';
import type { Account, AdminRole } from '@/lib/api-types';
import { ROLES } from '@/lib/roles';

/** Une action sur un compte : la requête et les textes qui l'accompagnent. */
export interface AccountAction {
  /** À l'infinitif, pour la fenêtre qui redemande la passkey. */
  purpose: string;
  path: ApiPath;
  request: Pick<ApiRequest, 'method' | 'body'>;
  /** Ce que l'admin lit une fois l'action faite. */
  done: string;
  /** Ce qui reste vrai si l'API attend l'accord d'un autre admin. */
  unchanged?: string;
  /** Messages plus précis que ceux de `lib/api.ts`, par statut HTTP. */
  errors?: Partial<Record<number, string>>;
  /**
   * Si l'API répond 503, l'action est faite mais le courriel n'est pas parti.
   * La refaire échouerait : fermer la modale et dire quoi faire à la place.
   */
  unsent?: string;
}

/** À dire avant une action sur un compte qui gère les accès. */
export const NEEDS_APPROVAL =
  "Un autre gestionnaire d'accès devra d'abord approuver : d'ici là, rien ne change.";

/** L'API ne dit pas à l'avance s'il existe quelqu'un pour approuver. */
export const MAY_NEED_APPROVAL =
  "S'il existe un autre gestionnaire d'accès actif, son accord sera demandé : d'ici là, rien ne change.";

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
    unchanged: `L'invitation pour ${email} n'est pas encore partie.`,
    errors: { 409: 'Un compte admin utilise déjà cette adresse.' },
    unsent: `Le courriel pour ${email} n'est pas parti. Si ce compte est dans la liste, ne l'invitez pas à nouveau : utilisez « Renvoyer l'invitation » sur sa ligne.`,
  };
}

/** Le compte n'est plus celui de la liste affichée. */
const OUTDATED =
  'Ce compte a changé entre-temps. Vérifiez-le dans la liste avant de recommencer.';

export function resendInvitation({ id, name, email }: Account): AccountAction {
  return {
    purpose: `renvoyer l'invitation de « ${name} »`,
    path: `/v1/admin/accounts/${id}/invitation/resend`,
    request: { method: 'POST' },
    done: `Nouvelle invitation envoyée à ${email}. Son code est valable 30 minutes, le précédent ne marche plus.`,
    errors: {
      404: OUTDATED,
      503: "Le courriel n'est pas parti. Réessayez dans quelques minutes.",
    },
  };
}

const CHANGED = { 404: OUTDATED, 409: OUTDATED };

/** Assez pour agir sur un compte et le nommer. */
type Target = Pick<Account, 'id' | 'name'>;

export const suspensionEffect = (name: string) =>
  `Les sessions de « ${name} » se fermeront et la connexion lui sera refusée.`;

export const reactivationEffect = (name: string) =>
  `« ${name} » pourra de nouveau se connecter, avec le même mot de passe et la même passkey.`;

export function changeRole(
  { id, name }: Target,
  role: AdminRole,
): AccountAction {
  return {
    purpose: `changer le rôle de « ${name} »`,
    path: `/v1/admin/accounts/${id}/role`,
    request: { method: 'PATCH', body: { role } },
    done: `« ${name} » a maintenant le rôle « ${ROLES[role].label} ».`,
    unchanged: `« ${name} » garde son rôle d'ici là.`,
    errors: CHANGED,
  };
}

export function suspend({ id, name }: Target): AccountAction {
  return {
    purpose: `suspendre le compte « ${name} »`,
    path: `/v1/admin/accounts/${id}/status`,
    request: { method: 'PATCH', body: { status: 'suspended' } },
    done: `Le compte « ${name} » est suspendu.`,
    unchanged: `Le compte « ${name} » n'est pas encore suspendu.`,
    errors: CHANGED,
  };
}

export function reactivate({ id, name }: Target): AccountAction {
  return {
    purpose: `réactiver le compte « ${name} »`,
    path: `/v1/admin/accounts/${id}/status`,
    request: { method: 'PATCH', body: { status: 'active' } },
    done: `Le compte « ${name} » est réactivé.`,
    unchanged: `Le compte « ${name} » reste suspendu d'ici là.`,
    errors: CHANGED,
  };
}
