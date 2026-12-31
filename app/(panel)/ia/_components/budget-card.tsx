import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Meter } from '@/components/ui/meter';
import type { AiUsageReport } from '@/lib/api-types';
import { formatEuros, formatNumber, formatPercent } from '@/lib/format-number';

/** Un coût inconnu n'est pas nul : il manque au total. */
function UnknownCost({ calls }: { calls: number | null }) {
  if (calls === 0) return null;
  return (
    <p className="text-muted">
      {calls === null
        ? "Le nombre d'appels au coût inconnu est masqué : la dépense réelle peut être plus élevée."
        : `Appels au coût inconnu, absents du total : ${formatNumber(calls)}. La dépense réelle est plus élevée.`}
    </p>
  );
}

function BudgetBadge({
  overBudget,
  unknownCostCalls,
}: Pick<AiUsageReport, 'overBudget' | 'unknownCostCalls'>) {
  if (overBudget) return <Badge tone="danger">Budget dépassé</Badge>;
  if (unknownCostCalls === 0) {
    return <Badge tone="success">Dans le budget</Badge>;
  }
  return <Badge>Dans le budget, hors coûts inconnus</Badge>;
}

export function BudgetCard({ report }: { report: AiUsageReport }) {
  const { spentEur, budgetEur, overBudget, unknownCostCalls } = report;

  return (
    <Card title="Dépense du mois">
      {spentEur === null ? (
        <p className="text-label">
          Pas de total : une partie du mois est déjà effacée. Budget prévu :{' '}
          {formatEuros(budgetEur)}.
        </p>
      ) : (
        <div className="flex flex-col gap-3 text-label">
          <p className="text-page-title">{formatEuros(spentEur)}</p>
          <Meter
            ratio={spentEur / budgetEur}
            tone={overBudget ? 'danger' : 'default'}
          />
          <p>
            {formatPercent(spentEur / budgetEur)} du budget de{' '}
            {formatEuros(budgetEur)}
          </p>
          <BudgetBadge {...report} />
          <UnknownCost calls={unknownCostCalls} />
        </div>
      )}
    </Card>
  );
}
