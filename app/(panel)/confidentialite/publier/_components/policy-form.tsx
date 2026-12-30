import type { FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { TextArea } from '@/components/ui/field';
import { formatNumber } from '@/lib/format-number';
import type { NextVersion } from './next-versions';
import { StepTitle } from './step-title';

export interface PolicyDraft {
  /** Vide tant que l'admin n'a pas choisi : rien n'est proposé d'office. */
  version: string;
  fr: string;
  en: string;
  /** L'admin a vérifié que l'application affiche le nouveau texte. */
  displayed: boolean;
}

/** Limite de l'API, pour chaque langue. */
const MAX_LENGTH = 2000;

function textError(text: string): string | undefined {
  const length = text.trim().length;
  if (length > MAX_LENGTH) {
    return `Texte trop long : retirez ${formatNumber(length - MAX_LENGTH)} caractère(s).`;
  }
  // Un champ encore vide n'est pas une erreur : `required` s'en charge.
  return text && !length ? 'Ce texte ne contient que des espaces.' : undefined;
}

/**
 * Sans `maxLength` : le navigateur couperait un collage trop long sans le dire,
 * et le texte serait publié tronqué.
 */
function ChangesField({
  value,
  onChange,
  ...props
}: {
  label: string;
  lang: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <TextArea
      {...props}
      required
      value={value}
      onChange={(event) => onChange(event.target.value)}
      help={`Envoyé par courriel et lu dans l'application. ${formatNumber(value.trim().length)} / ${formatNumber(MAX_LENGTH)} caractères.`}
      error={textError(value)}
    />
  );
}

export function PolicyForm({
  current,
  choices,
  draft,
  error,
  onChange,
  onReview,
}: {
  /** Numéro de la version en vigueur. */
  current: string;
  choices: NextVersion[];
  draft: PolicyDraft;
  /** Pourquoi la publication n'a pas eu lieu. */
  error?: string;
  onChange: (change: Partial<PolicyDraft>) => void;
  onReview: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = event.currentTarget.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    if (invalid) invalid.focus();
    else onReview();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div>
        <StepTitle>Publier une version</StepTitle>
        <p className="text-muted">
          Politique de confidentialité en vigueur : version {current}.
        </p>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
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
      <ChangesField
        label="Ce qui change, en français"
        lang="fr"
        value={draft.fr}
        onChange={(fr) => onChange({ fr })}
      />
      <ChangesField
        label="Ce qui change, en anglais"
        lang="en"
        value={draft.en}
        onChange={(en) => onChange({ en })}
      />
      <label className="flex cursor-pointer gap-3">
        <input
          type="checkbox"
          required
          checked={draft.displayed}
          onChange={(event) => onChange({ displayed: event.target.checked })}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          L&apos;application affiche déjà le nouveau texte
          <span className="block text-label text-muted">
            Sinon, chacun accepterait un texte qu&apos;il n&apos;a pas pu lire.
          </span>
        </span>
      </label>
      <div className="flex justify-end gap-2">
        <ButtonLink href="/confidentialite" variant="ghost">
          Annuler
        </ButtonLink>
        <Button type="submit">Continuer</Button>
      </div>
    </form>
  );
}
