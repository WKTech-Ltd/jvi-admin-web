'use client';

import { useLayoutEffect, useState } from 'react';
import { ApiContent } from '@/components/api-content';
import type { ConsentPolicyHistory } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { nextVersions } from './next-versions';
import { type PolicyDraft, PolicyForm } from './policy-form';
import { PolicyReview } from './policy-review';

const PATH = '/v1/admin/privacy/consent-policy';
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

  // Next.js garde les pages quittées : au retour, les textes sont encore là,
  // mais il faut les relire avant de publier.
  useLayoutEffect(() => () => setReviewing(false), []);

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
              onBack={() => setReviewing(false)}
              onPublish={() => {}}
            />
          ) : (
            <PolicyForm
              current={current}
              choices={choices}
              draft={draft}
              onChange={(change) => setDraft({ ...draft, ...change })}
              onReview={() => setReviewing(true)}
            />
          );
        }}
      </ApiContent>
    </div>
  );
}
