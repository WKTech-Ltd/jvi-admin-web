import { StatusMessage } from '@/components/ui/status-message';
import type { AiUsageReport } from '@/lib/api-types';
import { formatEuros, formatSeconds } from '@/lib/format-number';
import { isSlow } from './latency-card';

/** Les dépassements, en haut de l'écran pour se voir sans défiler. */
export function Overruns({ report }: { report: AiUsageReport }) {
  const { spentEur, budgetEur, overBudget, latency } = report;
  const slow = [
    { name: 'Analyse des récits trop lente', ...latency.extraction },
    { name: 'Restitutions trop lentes', ...latency.restitution },
  ].filter(isSlow);
  if (!overBudget && !slow.length) return null;

  return (
    <div role="alert" className="flex flex-col gap-2">
      {overBudget && spentEur !== null && (
        <StatusMessage tone="danger">
          Budget dépassé : {formatEuros(spentEur)} dépensés, pour{' '}
          {formatEuros(budgetEur)} prévus.
        </StatusMessage>
      )}
      {slow.map(({ name, p95Ms, thresholdMs }) => (
        <StatusMessage key={name} tone="danger">
          {name} : 95 % des appels durent jusqu&apos;à {formatSeconds(p95Ms)},
          pour {formatSeconds(thresholdMs)} visées.
        </StatusMessage>
      ))}
    </div>
  );
}
