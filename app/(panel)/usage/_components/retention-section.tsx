'use client';

import { ApiContent } from '@/components/api-content';
import { ExportButton } from '@/components/export-button';
import { MetricValue } from '@/components/metric-value';
import { Meter } from '@/components/ui/meter';
import { EmptyState } from '@/components/ui/states';
import { Table } from '@/components/ui/table';
import type { RetentionMetric, RetentionReport } from '@/lib/api-types';
import { formatMonth } from '@/lib/format-date';
import { formatNumber, formatPercent } from '@/lib/format-number';
import { useApi } from '@/lib/use-api';

/** Le taux avec ses comptes : 50 % de 6 comptes n'est pas 50 % de 600. */
function ReturnRate({
  metric: { status, retentionRatePercent, returnedAccounts, eligibleAccounts },
}: {
  metric: RetentionMetric;
}) {
  return (
    <div className="flex max-w-80 min-w-44 flex-col gap-1">
      <span>
        <MetricValue
          status={status}
          value={retentionRatePercent}
          format={(percent) => formatPercent(percent / 100)}
        />
        {returnedAccounts !== null && eligibleAccounts !== null && (
          <span className="text-label text-muted">
            {' '}
            ({formatNumber(returnedAccounts)}{' '}
            {returnedAccounts > 1 ? 'comptes' : 'compte'} sur{' '}
            {formatNumber(eligibleAccounts)})
          </span>
        )}
      </span>
      {retentionRatePercent !== null && (
        <Meter ratio={retentionRatePercent / 100} />
      )}
    </div>
  );
}

export function RetentionSection() {
  const report = useApi<RetentionReport>('/v1/admin/privacy/retention');

  return (
    <section
      aria-labelledby="fidelite"
      className="flex flex-col gap-4 text-label"
    >
      <h2 id="fidelite" className="text-setting">
        Fidélité
      </h2>
      <ApiContent result={report}>
        {({ definition, j7, j30 }) =>
          j7.length ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* L'API ne compte que ce jour-là (`definition.windows`). */}
                <p>
                  Sur tous les comptes créés un même mois, la part de ceux qui
                  ont ajouté un récit le 7e jour, ou le 30e jour, après leur
                  inscription.
                </p>
                <ExportButton
                  path="/v1/admin/privacy/retention/export"
                  fileName={`fidelite-${report.receivedAt?.slice(0, 10)}.csv`}
                >
                  Exporter la fidélité (CSV)
                </ExportButton>
              </div>
              <Table
                caption={definition.label}
                columns={[
                  "Mois d'inscription",
                  'Après 7 jours',
                  'Après 30 jours',
                ]}
              >
                {/* L'API décrit les mêmes mois, dans le même ordre, deux fois. */}
                {j7.map((after7, index) => (
                  <tr key={after7.cohortMonth}>
                    {/* Le 15 : le 1er à minuit UTC est encore la veille en Amérique. */}
                    <td>{formatMonth(`${after7.cohortMonth}-15`)}</td>
                    <td>
                      <ReturnRate metric={after7} />
                    </td>
                    <td>
                      <ReturnRate metric={j30[index]} />
                    </td>
                  </tr>
                ))}
              </Table>
              <div className="flex flex-col gap-1 text-muted">
                <p>
                  Seul ce jour compte : un récit ajouté la veille ou le
                  lendemain n&apos;entre pas dans le taux.
                </p>
                <p>{definition.population}</p>
                <p>
                  Masqué : moins de {definition.minimumCohortSize} comptes créés
                  ce mois-là. En attente : tous les comptes du mois n&apos;ont
                  pas encore atteint ce jour.
                </p>
                {/* Pas de taux global ici : seule l'API sait quels mois compter. */}
                <p>
                  Le taux de tous les mois réunis est dans l&apos;export, sans
                  les mois masqués.
                </p>
              </div>
            </div>
          ) : (
            <EmptyState>Aucun compte créé pour l&apos;instant.</EmptyState>
          )
        }
      </ApiContent>
    </section>
  );
}
