import { StatusMessage } from '@/components/ui/status-message';
import type { AiUsageReport } from '@/lib/api-types';
import { formatEuros } from '@/lib/format-number';

/** Les dépassements, en haut de l'écran pour se voir sans défiler. */
export function Overruns({ report }: { report: AiUsageReport }) {
  const { spentEur, budgetEur, overBudget } = report;
  if (!overBudget) return null;

  return (
    <div role="alert" className="flex flex-col gap-2">
      {overBudget && spentEur !== null && (
        <StatusMessage tone="danger">
          Budget dépassé : {formatEuros(spentEur)} dépensés, pour{' '}
          {formatEuros(budgetEur)} prévus.
        </StatusMessage>
      )}
    </div>
  );
}
