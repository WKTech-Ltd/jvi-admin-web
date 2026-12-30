import type { FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';
import type { NextVersion } from './next-versions';

export interface PolicyDraft {
  /** Vide tant que l'admin n'a pas choisi : rien n'est proposé d'office. */
  version: string;
}

export function PolicyForm({
  current,
  choices,
  draft,
  onChange,
  onReview,
}: {
  /** Numéro de la version en vigueur. */
  current: string;
  choices: NextVersion[];
  draft: PolicyDraft;
  onChange: (change: Partial<PolicyDraft>) => void;
  onReview: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onReview();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div>
        <h1 className="text-page-title">Publier une version</h1>
        <p className="text-muted">
          Politique de confidentialité en vigueur : version {current}.
        </p>
      </div>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-label">Version à publier</legend>
        {choices.map(({ version, type, effect, use }) => (
          <label
            key={version}
            className="flex cursor-pointer gap-3 rounded-sm border border-field p-4 has-checked:border-primary"
          >
            <input
              type="radio"
              name="version"
              required
              checked={version === draft.version}
              onChange={() => onChange({ version })}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>
              {version} : {type.toLowerCase()}
              <span className="block text-label">{effect}</span>
              <span className="block text-label text-muted">{use}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex justify-end gap-2">
        <ButtonLink href="/confidentialite" variant="ghost">
          Annuler
        </ButtonLink>
        <Button type="submit">Continuer</Button>
      </div>
    </form>
  );
}
