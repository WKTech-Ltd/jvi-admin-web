import { MetricValue } from '@/components/metric-value';
import { Meter } from '@/components/ui/meter';
import { Table } from '@/components/ui/table';
import type { AiUsageReport, AiUsageRow } from '@/lib/api-types';
import { formatEuros, formatNumber, formatPercent } from '@/lib/format-number';
import { serviceName, USAGES } from './usage-names';

const add = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

/** Les coûts connus, ou `null` s'il n'y en a aucun : jamais zéro par défaut. */
function knownCost(rows: AiUsageRow[]): number | null {
  const costs = rows.map((row) => row.costEur).filter((cost) => cost !== null);
  return costs.length ? add(costs) : null;
}

/** Une ligne masquée suffit à masquer la somme : partielle, elle tromperait. */
function total(rows: AiUsageRow[], field: 'calls' | 'unknownCostCalls') {
  const values = rows.map((row) => row[field]);
  return values.includes(null) ? null : add(values as number[]);
}

export function ServicesTable({
  report: { byUsage, suppressed },
}: {
  report: AiUsageReport;
}) {
  const spent = knownCost(byUsage);
  const services = [...Map.groupBy(byUsage, (row) => row.provider)]
    .map(([provider, rows]) => ({
      provider,
      usages: [...new Set(rows.map(({ usage }) => USAGES[usage] ?? usage))],
      calls: total(rows, 'calls'),
      unknown: total(rows, 'unknownCostCalls'),
      cost: knownCost(rows),
    }))
    .sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));

  return (
    <Table
      caption="Part de chaque service"
      columns={['Service', 'Appels', 'Coût connu', 'Part du coût connu']}
    >
      {services.map(({ provider, usages, calls, unknown, cost }) => (
        <tr key={provider}>
          <td className="w-2/5">
            {serviceName(provider)}
            <span className="block text-help text-muted">
              {usages.join(', ')}
            </span>
          </td>
          <td className="w-1/5">
            <MetricValue
              status={calls === null ? 'suppressed' : 'available'}
              value={calls}
            />
          </td>
          <td className="w-1/5">
            <MetricValue
              status={suppressed ? 'suppressed' : 'available'}
              value={cost}
              format={formatEuros}
            />
            {!!unknown && (
              <span className="block text-help text-muted">
                Appels au coût inconnu : {formatNumber(unknown)}
              </span>
            )}
          </td>
          <td className="w-1/5">
            {cost !== null && spent ? (
              <div className="flex min-w-32 flex-col gap-1">
                {formatPercent(cost / spent)}
                <Meter ratio={cost / spent} />
              </div>
            ) : (
              '—'
            )}
          </td>
        </tr>
      ))}
    </Table>
  );
}
