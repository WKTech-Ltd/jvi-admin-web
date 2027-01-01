import { useId } from 'react';
import { MetricValue } from '@/components/metric-value';
import { Badge } from '@/components/ui/badge';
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

/** Les deux durées, et le seuil en rouge. Les chiffres sont écrits à côté. */
function LatencyBars({
  p50Ms,
  p95Ms,
  thresholdMs,
}: Record<'p50Ms' | 'p95Ms' | 'thresholdMs', number>) {
  // Un peu de marge : sur le bord, le seuil ne se verrait pas.
  const end = Math.max(p95Ms, thresholdMs) * 1.1;
  const width = (value: number) => `${(value / end) * 100}%`;
  return (
    <div aria-hidden="true" className="flex gap-3 text-help">
      <div className="flex flex-col gap-2 pt-6 leading-8 text-muted">
        <span>50 %</span>
        <span>95 %</span>
      </div>
      <div className="relative flex grow flex-col gap-2 border-l border-border-strong pt-6">
        {[p50Ms, p95Ms].map((value, index) => (
          <div
            key={index}
            className="h-8 rounded-r-sm bg-linear-to-r from-primary/60 to-primary"
            style={{ width: width(value) }}
          />
        ))}
        <div
          className="absolute inset-y-0 border-l-2 border-danger"
          style={{ left: width(thresholdMs) }}
        >
          <span className="absolute right-2 whitespace-nowrap text-danger-text">
            {formatSeconds(thresholdMs)}
          </span>
        </div>
      </div>
    </div>
  );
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
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg border border-border p-6"
    >
      <h2 id={titleId} className="text-section">
        {title}
      </h2>
      {p95Ms === null || p50Ms === null ? (
        <p className="text-label text-muted">Aucun appel sur ce mois.</p>
      ) : (
        <div className="flex flex-col gap-3 text-label">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="text-quote">{formatSeconds(p95Ms)}</p>
            <Badge tone={slow ? 'danger' : 'success'}>
              {slow ? 'Trop lent' : 'Dans les temps'}
            </Badge>
          </div>
          <p>
            Durée maximale de 95 % des appels, pour {formatSeconds(thresholdMs)}{' '}
            visées
          </p>
          <LatencyBars p50Ms={p50Ms} p95Ms={p95Ms} thresholdMs={thresholdMs} />
          <div className="text-muted">
            <p>La moitié des appels durent {formatSeconds(p50Ms)} ou moins.</p>
            <p>
              Appels de plus de {formatSeconds(thresholdMs)} :{' '}
              <MetricValue status={status} value={overThreshold} />
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
