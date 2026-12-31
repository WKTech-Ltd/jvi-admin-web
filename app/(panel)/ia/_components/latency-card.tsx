import { MetricValue } from '@/components/metric-value';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { AiLatency } from '@/lib/api-types';
import { formatSeconds } from '@/lib/format-number';

/**
 * Le seuil vise 95 % des appels, comme les critères 10 et 11 de la recette
 * (`docs/recette-pilote.md` du backend).
 */
export function isSlow<T extends AiLatency>(
  latency: T,
): latency is T & { p95Ms: number } {
  return latency.p95Ms !== null && latency.p95Ms > latency.thresholdMs;
}

export function LatencyCard({
  title,
  latency,
}: {
  title: string;
  latency: AiLatency;
}) {
  const { status, thresholdMs, p50Ms, p95Ms, overThreshold } = latency;
  const slow = isSlow(latency);

  return (
    <Card title={title}>
      {p95Ms === null || p50Ms === null ? (
        <p className="text-label text-muted">Aucun appel sur ce mois.</p>
      ) : (
        <div className="flex flex-col gap-3 text-label">
          <p className="text-page-title">{formatSeconds(p95Ms)}</p>
          <p>
            Durée maximale de 95 % des appels, pour {formatSeconds(thresholdMs)}{' '}
            visées
          </p>
          <Badge tone={slow ? 'danger' : 'success'}>
            {slow ? 'Trop lent' : 'Dans les temps'}
          </Badge>
          <div className="text-muted">
            <p>La moitié des appels durent {formatSeconds(p50Ms)} ou moins.</p>
            <p>
              Appels de plus de {formatSeconds(thresholdMs)} :{' '}
              <MetricValue status={status} value={overThreshold} />
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
