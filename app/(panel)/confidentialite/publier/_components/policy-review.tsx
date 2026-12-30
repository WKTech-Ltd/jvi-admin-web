import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { StatusMessage } from '@/components/ui/status-message';
import type { NextVersion } from './next-versions';
import type { PolicyDraft } from './policy-form';
import { StepTitle } from './step-title';

/** Dernière lecture : après « Publier », rien ne s'annule. */
export function PolicyReview({
  current,
  next,
  draft,
  pending,
  error,
  onBack,
  onPublish,
}: {
  current: string;
  next: NextVersion;
  draft: PolicyDraft;
  /** Publication en cours : plus rien ne se clique. */
  pending: boolean;
  error?: string;
  onBack: () => void;
  onPublish: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <StepTitle>Relisez avant de publier</StepTitle>
      <StatusMessage tone="warning">
        Publication immédiate et définitive : elle ne s&apos;annule pas. Un
        courriel part à chaque utilisateur concerné.
      </StatusMessage>
      <dl className="flex flex-col gap-4 [&_dd]:wrap-anywhere [&_dd]:whitespace-pre-line [&_dt]:text-label [&_dt]:text-muted">
        <div>
          <dt>Version</dt>
          <dd>
            {next.version} : {next.type.toLowerCase()}, après la {current}
          </dd>
        </div>
        <div>
          <dt>Effet</dt>
          <dd>{next.effect}</dd>
        </div>
        <div>
          <dt>Ce qui change, en français</dt>
          <dd lang="fr">{draft.fr.trim()}</dd>
        </div>
        <div>
          <dt>Ce qui change, en anglais</dt>
          <dd lang="en">{draft.en.trim()}</dd>
        </div>
      </dl>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={pending} onClick={onBack}>
          Corriger
        </Button>
        <Button
          variant="danger"
          pending={pending}
          // Le second clic d'un double-clic sur « Continuer » peut tomber ici.
          onClick={(event) => {
            if (event.detail < 2) onPublish();
          }}
        >
          Publier la version {next.version}
        </Button>
      </div>
    </div>
  );
}
