'use client';

import { useLayoutEffect, useState } from 'react';
import { ApiContent } from '@/components/api-content';
import { ButtonLink } from '@/components/ui/button';
import type { ApiError } from '@/lib/api';
import type { ConsentPolicy, ConsentPolicyHistory } from '@/lib/api-types';
import { runSensitive } from '@/lib/identity';
import { callWithSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import { nextVersions } from './next-versions';
import { type PolicyDraft, PolicyForm } from './policy-form';
import { PolicyReview } from './policy-review';
import { StepTitle } from './step-title';

const PATH = '/v1/admin/privacy/consent-policy';
const CONFLICT =
  'Une autre version vient de paraître. Vos textes sont gardés : relisez-les, puis choisissez de nouveau la version à publier.';
const NO_DRAFT: PolicyDraft = {
  version: '',
  fr: '',
  en: '',
  displayed: false,
};

export function PublishScreen() {
  const history = useApi<ConsentPolicyHistory>(PATH);
  const [draft, setDraft] = useState(NO_DRAFT);
  const [reviewing, setReviewing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  /** Numéro de la version que l'admin vient de publier. */
  const [published, setPublished] = useState<string>();

  // Next.js garde les pages quittées : au retour, les textes sont encore là,
  // mais il faut les relire avant de publier.
  useLayoutEffect(
    () => () => {
      setReviewing(false);
      setError(undefined);
      setPublished(undefined);
    },
    [],
  );

  async function publish() {
    const { version, fr, en } = draft;
    setError(undefined);
    setPending(true);
    try {
      await runSensitive(`publier la version ${version}`, () =>
        callWithSession<ConsentPolicy>(PATH, {
          method: 'POST',
          body: { version, changes: { fr: fr.trim(), en: en.trim() } },
        }),
      );
      setDraft(NO_DRAFT);
      setPublished(version);
    } catch (failure) {
      const { status, code, message } = failure as ApiError;
      setError(status === 409 ? CONFLICT : message);
      // Sans choix, l'écran revient au formulaire : la liste peut être en retard.
      if (status === 409) setDraft((draft) => ({ ...draft, version: '' }));
      // Sans réponse, la version a pu paraître : la liste le dira.
      if (code !== 'IDENTITY_NOT_CONFIRMED') history.reload();
    } finally {
      setPending(false);
    }
  }

  if (published) {
    return (
      <div className="flex max-w-3xl flex-col items-start gap-6 p-6">
        <StepTitle>La version {published} est en vigueur</StepTitle>
        <p>Un courriel va partir à chaque utilisateur concerné.</p>
        <ButtonLink href="/confidentialite">Voir les versions</ButtonLink>
      </div>
    );
  }

  return (
    <div className="max-w-3xl p-6">
      <ApiContent result={history}>
        {({ versions: [{ version: current }] }) => {
          const choices = nextVersions(current);
          const next = choices.find(({ version }) => version === draft.version);
          // Le choix peut ne plus exister, si une version vient de paraître.
          return reviewing && next ? (
            <PolicyReview
              current={current}
              next={next}
              draft={draft}
              pending={pending}
              error={error}
              onBack={() => {
                setError(undefined);
                setReviewing(false);
              }}
              onPublish={publish}
            />
          ) : (
            <PolicyForm
              current={current}
              choices={choices}
              draft={draft}
              error={error}
              onChange={(change) => {
                // Après un échec, on peut arriver ici depuis la relecture.
                setReviewing(false);
                setDraft({ ...draft, ...change });
              }}
              onReview={() => {
                setError(undefined);
                setReviewing(true);
              }}
            />
          );
        }}
      </ApiContent>
    </div>
  );
}
