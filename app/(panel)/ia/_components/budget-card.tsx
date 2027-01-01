import { HighlightCard } from '@/components/ui/highlight-card';
import { Meter } from '@/components/ui/meter';
import type { AiUsageReport } from '@/lib/api-types';
import { formatFcfa, formatNumber, formatPercent } from '@/lib/format-number';

/** Un coût inconnu n'est pas nul : il manque au total. */
function UnknownCost({ calls }: { calls: number | null }) {
  if (calls === 0) return null;
  return (
    <p>
      {calls === null
        ? "Le nombre d'appels au coût inconnu est masqué : la dépense réelle peut être plus élevée."
        : `Appels au coût inconnu, absents du total : ${formatNumber(calls)}. La dépense réelle est plus élevée.`}
    </p>
  );
}

function verdict({
  overBudget,
  unknownCostCalls,
}: Pick<AiUsageReport, 'overBudget' | 'unknownCostCalls'>): string {
  if (overBudget) return 'Budget dépassé';
  return unknownCostCalls === 0
    ? 'Dans le budget'
    : 'Dans le budget, hors coûts inconnus';
}

export function BudgetCard({ report }: { report: AiUsageReport }) {
  const { spentEur, budgetEur, unknownCostCalls } = report;

  return (
    <HighlightCard title="Dépense du mois" tone="orange">
      {spentEur === null ? (
        <p>
          Pas de total : une partie du mois est déjà effacée. Budget prévu :{' '}
          {formatFcfa(budgetEur)}.
        </p>
      ) : (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-quote">{formatFcfa(spentEur)}</span>{' '}
            <span>sur {formatFcfa(budgetEur)} de budget</span>
          </p>
          <Meter ratio={spentEur / budgetEur} tone="onOrange" />
          <p className="flex flex-wrap justify-between gap-x-4">
            <span>{formatPercent(spentEur / budgetEur)} du budget mensuel</span>{' '}
            <strong>{verdict(report)}</strong>
          </p>
          <UnknownCost calls={unknownCostCalls} />
        </>
      )}
    </HighlightCard>
  );
}
