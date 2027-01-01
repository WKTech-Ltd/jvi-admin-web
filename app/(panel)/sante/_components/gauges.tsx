import { failedText, State } from './part-state';
import type { PartState, ServicePart } from './service-parts';

/** Ce que voit un utilisateur de l'application, dans l'ordre de la maquette. */
const MAIN_PARTS = ['transcription', 'emotion', 'story', 'expense'];

const ARC: Record<PartState, string> = {
  silent: 'stroke-gauge-down',
  failing: 'stroke-gauge-down',
  unstable: 'stroke-gauge-down',
  unknown: 'stroke-surface-3',
  up: 'stroke-gauge-up',
};

/**
 * L'arc est d'une seule couleur : l'API ne compte pas les tâches réussies, un
 * pourcentage serait inventé.
 */
function Gauge({ part: { name, state, queue } }: { part: ServicePart }) {
  const silent = state === 'silent' || !queue;
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <p className="text-body font-semibold">{name}</p>
      <div className="text-label">
        <State state={state} />
      </div>
      <div className="relative mx-auto mt-auto w-full max-w-60">
        <svg aria-hidden="true" viewBox="0 0 120 62" className="w-full">
          <path
            d="M6 60a54 54 0 0 1 108 0"
            fill="none"
            strokeWidth="8"
            className={ARC[state]}
          />
        </svg>
        <p className="absolute inset-x-0 bottom-0 flex flex-col text-center">
          <span className="text-section">
            {silent ? 'Inconnu' : failedText(queue.failed)}
          </span>{' '}
          <span className="text-help text-muted">Échecs en 15 min</span>
        </p>
      </div>
    </li>
  );
}

export function Gauges({ parts }: { parts: ServicePart[] }) {
  const main = MAIN_PARTS.map((key) =>
    parts.find((part) => part.key === key),
  ).filter((part) => part !== undefined);
  return (
    <ul
      aria-label="Fonctions principales"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {main.map((part) => (
        <Gauge key={part.key} part={part} />
      ))}
    </ul>
  );
}
