import type {
  HealthStatus,
  MonitoringStatus,
  QueueHealth,
} from '@/lib/api-types';

type PartKey = {
  [Group in keyof MonitoringStatus]: keyof MonitoringStatus[Group];
}[keyof MonitoringStatus];

const NAMES: Record<PartKey, string> = {
  neo4j: 'Base de données (Neo4j)',
  redis: 'Gestion des files (Redis)',
  transcription: 'Transcription des récits dictés',
  emotion: 'Détection des émotions',
  expense: 'Détection des dépenses',
  story: 'Restitutions et bilans',
  notification: 'Notifications',
  embedding: 'Indexation des récits',
  transaction: 'Suivi des transactions',
  dialogue: 'Dialogue avec le passé',
  mail: 'Courriels',
};

/**
 * `failing` : des tâches ont été abandonnées. `unstable` : des erreurs, mais un
 * nouvel essai a pu les rattraper. `unknown` : rien n'a pu être vérifié.
 */
export type PartState = 'silent' | 'failing' | 'unstable' | 'unknown' | 'up';

export interface ServicePart {
  key: string;
  name: string;
  state: PartState;
  /** Absente si la partie travaille sans file, comme les courriels. */
  queue?: QueueHealth;
}

/** Les problèmes d'abord, ce qui fonctionne à la fin. */
const rank = ({ state }: ServicePart) =>
  state === 'up' ? 2 : state === 'unknown' ? 1 : 0;

/** Une file qui n'a pas répondu arrive `down`, sans aucun échec. */
function queueState({ status, failed }: QueueHealth): PartState {
  if (status === 'up') return 'up';
  return failed ? 'failing' : 'silent';
}

/**
 * Une partie par nom de l'API : la file et le module qui portent le même nom
 * font le même travail. Un nom ajouté à l'API sans nous garde son code.
 *
 * À rang égal, l'ordre de l'API reste : la base et Redis, dont tout dépend,
 * passent en premier.
 */
export function serviceParts(status: MonitoringStatus): ServicePart[] {
  const dependencies: Record<string, HealthStatus> = status.dependencies;
  const queues: Record<string, QueueHealth | undefined> = status.queues;
  const modules: Record<string, HealthStatus> = status.modules;

  function stateOf(key: string): PartState {
    if (dependencies[key]) return dependencies[key] === 'up' ? 'up' : 'silent';
    const queue = queues[key];
    const state = queue ? queueState(queue) : 'up';
    if (state !== 'up') return state;
    if (modules[key] === 'down') return 'unstable';
    // Les erreurs sont comptées dans Redis : sans lui, l'API répond `up`.
    return dependencies.redis === 'down' ? 'unknown' : 'up';
  }

  const keys = new Set(
    [dependencies, queues, modules].flatMap((group) => Object.keys(group)),
  );
  return [...keys]
    .map((key) => ({
      key,
      name: NAMES[key as PartKey] ?? key,
      state: stateOf(key),
      queue: queues[key],
    }))
    .sort((a, b) => rank(a) - rank(b));
}
