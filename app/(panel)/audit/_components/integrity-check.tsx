import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { StatusMessage } from '@/components/ui/status-message';
import type { ApiError } from '@/lib/api';
import type { AuditAnomaly, AuditIntegrity } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { callWithSession } from '@/lib/session';

function anomalyText(anomaly: AuditAnomaly): string {
  switch (anomaly.type) {
    case 'modified':
      return `Entrée n° ${anomaly.seq}, du ${formatDateTime(anomaly.createdAt)} : modifiée.`;
    case 'missing':
      return anomaly.fromSeq === anomaly.toSeq
        ? `Entrée n° ${anomaly.fromSeq} : supprimée.`
        : `Entrées n° ${anomaly.fromSeq} à ${anomaly.toSeq} : supprimées.`;
    case 'unsigned':
      return `Entrée ${anomaly.eventId}, datée du ${formatDateTime(anomaly.createdAt)} : ajoutée sans passer par l'application.`;
    case 'chain_altered':
      return `Protection de l'historique altérée, constat du ${formatDateTime(anomaly.at)}. Ce constat reste affiché pour de bon.`;
  }
}

function Verdict({ integrity }: { integrity: AuditIntegrity }) {
  const { status, checkedEvents, unverifiableEvents, anomalyCount } = integrity;
  switch (status) {
    case 'intact':
      return (
        <StatusMessage>
          Historique intact. Entrées vérifiées : {checkedEvents}.
        </StatusMessage>
      );
    case 'incomplete':
      return (
        <StatusMessage tone="warning">
          Vérification incomplète. Entrées impossibles à vérifier, faute de leur
          clé : {unverifiableEvents} sur {checkedEvents}. Rien d&apos;anormal
          dans les autres.
        </StatusMessage>
      );
    case 'altered':
      return (
        <StatusMessage tone="danger">
          Historique modifié hors de l&apos;application. Anomalies :{' '}
          {anomalyCount}.
        </StatusMessage>
      );
  }
}

/**
 * Seulement au clic : l'API relit tout l'historique, et l'accepte cinq fois par
 * minute.
 */
export function IntegrityCheck() {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<ApiError>();
  /** Avec sa date : Next.js garde la page, le résultat peut être ancien. */
  const [result, setResult] = useState<
    AuditIntegrity & { checkedAt: string }
  >();

  async function check() {
    setChecking(true);
    setError(undefined);
    setResult(undefined);
    try {
      const integrity = await callWithSession<AuditIntegrity>(
        '/v1/admin/audit/integrity',
      );
      setResult({ ...integrity, checkedAt: new Date().toISOString() });
    } catch (error) {
      setError(error as ApiError);
    } finally {
      setChecking(false);
    }
  }

  return (
    <section
      aria-label="Intégrité de l'historique"
      className="flex flex-col gap-3 text-label"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted">
          La vérification cherche les entrées modifiées, supprimées ou ajoutées
          directement dans la base.
        </p>
        <Button
          variant="secondary"
          size="sm"
          pending={checking}
          onClick={check}
        >
          Vérifier l&apos;intégrité
        </Button>
      </div>
      <div role="status">{result && <Verdict integrity={result} />}</div>
      {error && <ErrorMessage>{error.message}</ErrorMessage>}
      {result && (
        <>
          {result.anomalies.length > 0 && (
            <ul className="flex max-h-60 list-disc flex-col gap-1 overflow-y-auto pl-6 wrap-anywhere">
              {result.anomalies.map((anomaly, index) => (
                <li key={index}>{anomalyText(anomaly)}</li>
              ))}
            </ul>
          )}
          {result.anomalyCount > result.anomalies.length && (
            <p>
              Seules les {result.anomalies.length} premières anomalies sont
              affichées.
            </p>
          )}
          <p className="text-muted">
            Vérifié le {formatDateTime(result.checkedAt)}. Historique protégé
            depuis le {formatDateTime(result.protectedSince)} : notez cette
            date. Si elle avance sans raison, tout l&apos;historique a pu être
            effacé.
          </p>
        </>
      )}
    </section>
  );
}
