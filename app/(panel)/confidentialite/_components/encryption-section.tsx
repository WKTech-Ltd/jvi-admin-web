'use client';

import { ApiContent } from '@/components/api-content';
import { Badge } from '@/components/ui/badge';
import { StatusMessage } from '@/components/ui/status-message';
import { Table } from '@/components/ui/table';
import type { EncryptionStatus } from '@/lib/api-types';
import { formatNumber } from '@/lib/format-number';
import { useApi } from '@/lib/use-api';

type Field = keyof EncryptionStatus['fields'];

const FIELD_LABELS: Record<Field, string> = {
  title: 'Titre saisi',
  aiTitle: "Titre proposé par l'IA",
  content: 'Texte du récit',
  mood: 'Humeur',
  tags: 'Étiquettes',
  emotion: 'Émotion détectée',
  pendingExpenses: 'Dépenses à préciser',
};

/** Visible dès la première valeur en clair, quel que soit son type. */
function ClearDataAlert({ fields }: Pick<EncryptionStatus, 'fields'>) {
  const count = Object.values(fields).reduce(
    (sum, { clear }) => sum + clear,
    0,
  );
  if (!count) return null;
  return (
    <div role="alert">
      <StatusMessage tone="danger">
        Des données sensibles ne sont pas chiffrées. Valeurs en clair :{' '}
        {formatNumber(count)}. Prévenez l&apos;équipe technique.
      </StatusMessage>
    </div>
  );
}

/** Des nombres, jamais de texte ni d'identifiant : rien ne se règle ici. */
export function EncryptionSection() {
  const result = useApi<EncryptionStatus>(
    '/v1/admin/privacy/encryption-status',
  );

  return (
    <section
      aria-labelledby="chiffrement"
      className="flex flex-col gap-4 text-label"
    >
      <div>
        <h2 id="chiffrement" className="text-setting">
          Chiffrement des données
        </h2>
        {/* Ne pas écrire « tout est sécurisé » : l'API compte, sans déchiffrer. */}
        <p className="text-muted">
          Simple comptage : les valeurs chiffrées sont reconnues à leur format,
          sans vérifier qu&apos;elles se déchiffrent. Les valeurs vides ne
          comptent pas.
        </p>
      </div>
      <ApiContent result={result}>
        {({ entries, fields }) => (
          <div className="flex flex-col gap-4">
            <ClearDataAlert fields={fields} />
            <p>Récits enregistrés : {formatNumber(entries)}</p>
            <Table
              caption="Valeurs chiffrées ou en clair, par type de donnée"
              hideCaption
              columns={['Type de donnée', 'Chiffrées', 'En clair']}
            >
              {Object.entries(fields).map(([field, { encrypted, clear }]) => (
                <tr key={field}>
                  <td className="w-1/2">
                    {/* Un type ajouté à l'API sans nous garde son nom. */}
                    {FIELD_LABELS[field as Field] ?? field}
                  </td>
                  <td className="w-1/4">{formatNumber(encrypted)}</td>
                  <td className="w-1/4">
                    {clear ? (
                      <Badge tone="danger">{formatNumber(clear)}</Badge>
                    ) : (
                      0
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </ApiContent>
    </section>
  );
}
