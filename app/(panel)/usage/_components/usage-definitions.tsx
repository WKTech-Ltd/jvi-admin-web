import type { UsageReport } from '@/lib/api-types';

/** Les définitions sont celles de l'API, qui fait le calcul. */
export function UsageDefinitions({
  definition: { activeUser, story, population, minimumCohortSize, granularity },
}: Pick<UsageReport, 'definition'>) {
  const definitions = {
    'Utilisateur actif': activeUser,
    Restitution: story,
    'Comptes pris en compte': population,
    Masqué:
      `Moins de ${minimumCohortSize} personnes concernées.` +
      (granularity === 'day'
        ? ' Un seul jour dans ce cas masque toute sa semaine.'
        : ''),
    'En attente': "La semaine n'est pas terminée.",
  };
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
      {Object.entries(definitions).map(([term, text]) => (
        <div key={term} className="sm:contents">
          <dt>{term}</dt>
          <dd className="text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
