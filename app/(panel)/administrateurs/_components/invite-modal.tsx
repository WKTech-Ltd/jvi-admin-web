import { type FormEvent, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { TextField } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import type { AdminRole } from '@/lib/api-types';
import { ROLES } from '@/lib/roles';
import { type Invitation, invite, MAY_NEED_APPROVAL } from './account-actions';
import { RoleSelect } from './role-select';
import { type ActionModalProps, useAccountAction } from './use-account-action';

/**
 * Deux temps dans la même fenêtre : saisir, puis relire. L'adresse compte : qui
 * reçoit le code ouvre le compte.
 */
export function InviteModal({ onClose, onSettled }: ActionModalProps) {
  const formId = useId();
  const [role, setRole] = useState<AdminRole | ''>('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const { pending, error, launch, reset } = useAccountAction(onSettled);

  function review(event: FormEvent) {
    event.preventDefault();
    if (role) setInvitation({ email: email.trim(), name: name.trim(), role });
  }

  if (invitation) {
    return (
      <Modal
        title="Relisez l'invitation"
        description="La personne qui reçoit ce courriel pourra ouvrir le compte. Vérifiez chaque lettre de l'adresse."
        busy={pending}
        onClose={onClose}
        actions={
          <>
            <Button
              key="corriger"
              variant="ghost"
              size="lg"
              disabled={pending}
              autoFocus
              onClick={() => {
                reset();
                setInvitation(null);
              }}
            >
              Corriger
            </Button>
            <Button
              key="envoyer"
              size="lg"
              pending={pending}
              // Le second clic d'un double-clic sur « Continuer » tombe ici.
              onClick={(event) => {
                if (event.detail < 2) launch(invite(invitation));
              }}
            >
              Envoyer
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <dl className="flex flex-col gap-3 [&_dt]:text-label [&_dt]:text-muted">
            <div>
              <dt>Adresse e-mail</dt>
              <dd className="font-bold break-all">{invitation.email}</dd>
            </div>
            <div>
              <dt>Nom</dt>
              <dd className="wrap-anywhere">{invitation.name}</dd>
            </div>
            <div>
              <dt>Rôle</dt>
              <dd>
                {ROLES[invitation.role].label}
                <span className="block text-label text-muted">
                  {ROLES[invitation.role].description}
                </span>
              </dd>
            </div>
          </dl>
          {invitation.role === 'access_manager' && (
            <p className="text-label">{MAY_NEED_APPROVAL}</p>
          )}
          {error && <ErrorMessage>{error}</ErrorMessage>}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Envoyer une invitation"
      description="Invitez une personne à rejoindre l'administration de Griomino."
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} size="lg">
            Continuer
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={review} className="flex flex-col gap-4">
        <RoleSelect value={role} onChange={setRole} />
        <TextField
          label="Nom et prénom"
          name="name"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          pattern=".*\S.*"
          title="Au moins une lettre"
          maxLength={100}
          required
        />
        <TextField
          label="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="off"
          placeholder="prenom@exemple.fr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={254}
          required
          // Au retour de la relecture. À l'ouverture, `showModal` choisit le
          // premier champ.
          autoFocus
        />
      </form>
    </Modal>
  );
}
