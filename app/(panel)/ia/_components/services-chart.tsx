import { useId } from 'react';
import { formatPercent } from '@/lib/format-number';
import type { Service } from './services';

const COLORS = ['bg-service-1', 'bg-service-2', 'bg-service-3', 'bg-lavender'];
const TICKS = [1, 0.75, 0.5, 0.25, 0];

/** La part de chaque service dans les coûts connus, en barres verticales. */
export function ServicesChart({
  services,
  suppressed,
}: {
  services: Service[];
  suppressed: boolean;
}) {
  const titleId = useId();
  const shown = services.flatMap(({ provider, name, share }) =>
    share === null ? [] : [{ provider, name, share }],
  );

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-6 rounded-xl bg-panel p-6 text-label"
    >
      <h2
        id={titleId}
        className="border-b border-border-strong pb-4 text-section"
      >
        Consommation par service
      </h2>
      {shown.length ? (
        <div className="flex grow gap-4">
          <div
            aria-hidden="true"
            className="mb-16 flex min-h-64 flex-col justify-between text-help tabular-nums"
          >
            {TICKS.map((tick) => (
              <span key={tick} className="flex h-0 items-center justify-end">
                {formatPercent(tick)}
              </span>
            ))}
          </div>
          <ul className="flex grow justify-around gap-2">
            {shown.map(({ provider, name, share }, index) => (
              <li
                key={provider}
                className="flex max-w-32 flex-1 flex-col items-center"
              >
                <div
                  aria-hidden="true"
                  className="flex min-h-64 w-12 grow items-end overflow-hidden rounded-lg bg-panel-track"
                >
                  <div
                    className={`w-full ${COLORS[index % COLORS.length]}`}
                    style={{ height: `${share * 100}%` }}
                  />
                </div>
                <p className="flex h-16 flex-col pt-2 text-center">
                  <span className="font-semibold">{formatPercent(share)}</span>{' '}
                  <span className="text-help">{name}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p>
          {suppressed
            ? 'Parts masquées : trop peu de personnes concernées.'
            : 'Aucun coût connu sur ce mois.'}
        </p>
      )}
    </section>
  );
}
