'use client';

import { useState } from 'react';
import { ApiContent } from '@/components/api-content';
import type { ConsentPolicyHistory } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { nextVersions } from './next-versions';
import { type PolicyDraft, PolicyForm } from './policy-form';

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

  return (
    <div className="max-w-3xl p-6">
      <ApiContent result={history}>
        {({ versions: [current] }) => (
          <PolicyForm
            current={current.version}
            choices={nextVersions(current.version)}
            draft={draft}
            onChange={(change) => setDraft({ ...draft, ...change })}
            onReview={() => {}}
          />
        )}
      </ApiContent>
    </div>
  );
}
