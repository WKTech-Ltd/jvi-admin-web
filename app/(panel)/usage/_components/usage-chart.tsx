import { useId, useState } from 'react';
import { MetricValue } from '@/components/metric-value';
import { formatDays, formatShortDay } from '@/lib/format-date';
import { formatNumber } from '@/lib/format-number';
import { scale } from './scale';
import { Trend } from './trend';
import type { Granularity } from './usage-filters';
import type { UsageMetric, UsagePeriod } from './usage-metrics';

const MAX_DATES = 4;

/**
 * Une colonne par période. Une valeur masquée ou en attente laisse une zone
 * grise ; un vrai zéro, un trait sur l'axe. Le dessin est ignoré des lecteurs
 * d'écran, qui ont le tableau.
 */
export function UsageChart({
  metric: { title, read },
  periods,
  granularity,
}: {
  metric: UsageMetric;
  periods: UsagePeriod[];
  granularity: Granularity;
}) {
  const titleId = useId();
  const [hovered, setHovered] = useState<UsagePeriod>();
  const points = periods.map((period) => ({ period, ...read(period) }));
  // Sans survol, la dernière période terminée : celle en cours n'a rien à dire.
  const shown =
    points.find(({ period }) => period === hovered) ??
    points.findLast(({ status }) => status !== 'pending') ??
    points[points.length - 1];
  const ticks = scale(Math.max(...points.map(({ value }) => value ?? 0)));
  const top = ticks[ticks.length - 1];
  const dateEvery = Math.ceil(points.length / MAX_DATES);

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border p-6"
    >
      <h2 id={titleId} className="text-section">
        {title}
      </h2>
      <div className="flex flex-col gap-1">
        <p className="text-page-title">
          <MetricValue status={shown.status} value={shown.value} />
        </p>
        <p className="text-label text-muted">
          {formatDays(shown.period.periodStart, shown.period.periodEnd)}
        </p>
        <Trend
          value={shown.value}
          previous={points[points.indexOf(shown) - 1]?.value}
          granularity={granularity}
        />
      </div>
      <div
        aria-hidden="true"
        className="flex gap-2 pt-2 text-help text-muted"
        onMouseLeave={() => setHovered(undefined)}
      >
        {/* Sans hauteur, chaque nombre se centre sur sa ligne. */}
        <div className="flex h-40 flex-col-reverse justify-between tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="flex h-0 items-center justify-end">
              {formatNumber(tick)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 grow flex-col gap-2">
          <div className="relative h-40">
            <div className="absolute inset-0 flex flex-col justify-between">
              {ticks.map((tick) => (
                <div key={tick} className="-mb-px border-t border-border" />
              ))}
            </div>
            <div className="absolute inset-0 flex">
              {points.map(({ period, status, value }) => (
                <div
                  key={period.periodStart}
                  data-status={status}
                  onMouseEnter={() => setHovered(period)}
                  className="group flex flex-1 items-end justify-center data-[status=available]:px-px not-data-[status=available]:bg-surface-3"
                >
                  {value !== null && (
                    <div
                      className="min-h-0.5 w-full max-w-6 rounded-t-sm bg-levels group-hover:opacity-70"
                      style={{ height: `${(value / top) * 100}%` }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="flex">
            {points.map(({ period }, index) => (
              <div key={period.periodStart} className="flex-1">
                {index % dateEvery === 0 && (
                  <span className="block w-0 whitespace-nowrap">
                    {formatShortDay(period.periodStart)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
