import { MetricValue } from '@/components/metric-value';
import { Table } from '@/components/ui/table';
import { formatDays } from '@/lib/format-date';
import { USAGE_METRICS, type UsagePeriod } from './usage-metrics';

/** Les chiffres des graphiques, replié : jusqu'à 91 lignes. */
export function UsageTable({ periods }: { periods: UsagePeriod[] }) {
  return (
    <details>
      <summary className="w-fit cursor-pointer py-2">
        Voir les chiffres en tableau
      </summary>
      <Table
        caption="Usage par période, de la plus récente à la plus ancienne"
        hideCaption
        columns={['Période', ...USAGE_METRICS.map(({ title }) => title)]}
      >
        {periods.toReversed().map((period) => (
          <tr key={period.periodStart}>
            <td>{formatDays(period.periodStart, period.periodEnd)}</td>
            {USAGE_METRICS.map(({ title, read }) => (
              <td key={title}>
                <MetricValue {...read(period)} />
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </details>
  );
}
