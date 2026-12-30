'use client';

import { ApiContent } from '@/components/api-content';
import { ButtonLink } from '@/components/ui/button';
import { Table } from '@/components/ui/table';
import type { ConsentPolicyHistory } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useApi } from '@/lib/use-api';

type Version = ConsentPolicyHistory['versions'][number];

const COLUMNS = ['Version', 'Type', 'Ce qui change', 'Date'];

/** Le résumé écrit pour les utilisateurs : jusqu'à 2 000 caractères. */
function Changes({ changes }: Pick<Version, 'changes'>) {
  if (!changes) return 'Version de départ, sans résumé.';
  return (
    <div className="flex min-w-72 flex-col gap-1 py-4 wrap-anywhere whitespace-pre-line">
      <p>{changes.fr}</p>
      <details className="text-label text-muted">
        <summary className="cursor-pointer">Version anglaise</summary>
        <p lang="en">{changes.en}</p>
      </details>
    </div>
  );
}

/** Les largeurs fixes alignent les deux tableaux entre eux. */
function PolicyTable({
  caption,
  versions,
}: {
  caption: string;
  versions: Version[];
}) {
  return (
    <Table caption={caption} columns={COLUMNS}>
      {versions.map(({ version, asksConsent, changes, publishedAt }) => (
        <tr key={version}>
          <td className="w-1/10">{version}</td>
          <td className="w-1/5">
            {asksConsent ? 'Majeure' : 'Mineure'}
            <span className="block text-help text-muted">
              {asksConsent
                ? 'Accord demandé à chacun'
                : 'Information seulement'}
            </span>
          </td>
          <td className="w-1/2">
            <Changes changes={changes} />
          </td>
          <td className="w-1/5">
            {publishedAt ? formatDateTime(publishedAt) : 'Sans date'}
          </td>
        </tr>
      ))}
    </Table>
  );
}

/** La première version de l'API est celle en vigueur. */
export function PolicySection() {
  const result = useApi<ConsentPolicyHistory>(
    '/v1/admin/privacy/consent-policy',
  );

  return (
    <section aria-labelledby="politique" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="politique" className="text-setting">
          Politique de confidentialité
        </h2>
        <ButtonLink href="/confidentialite/publier">
          Publier une version
        </ButtonLink>
      </div>
      <ApiContent result={result}>
        {({ versions: [current, ...past] }) => (
          <div className="flex flex-col gap-6">
            <PolicyTable caption="En vigueur" versions={[current]} />
            {past.length > 0 && (
              <PolicyTable caption="Versions passées" versions={past} />
            )}
          </div>
        )}
      </ApiContent>
    </section>
  );
}
