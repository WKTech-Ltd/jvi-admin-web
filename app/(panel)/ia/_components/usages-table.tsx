import { MetricValue } from '@/components/metric-value';
import { Table } from '@/components/ui/table';
import type { AiUsageReport } from '@/lib/api-types';
import { formatEuros, formatSeconds } from '@/lib/format-number';
import { serviceName, USAGES } from './usage-names';

const COLUMNS = [
  'Usage',
  'Appels',
  'Échecs',
  'Coût connu',
  '50 % en moins de',
  '95 % en moins de',
];

/** Une ligne par usage et par modèle. Les durées ne sont jamais masquées. */
export function UsagesTable({
  report: { byUsage, suppressed },
}: {
  report: AiUsageReport;
}) {
  return (
    <Table caption="Détail par usage" columns={COLUMNS}>
      {byUsage.map((row) => (
        <tr key={`${row.usage} ${row.provider} ${row.model}`}>
          <td className="w-3/10">
            {USAGES[row.usage] ?? row.usage}
            <span className="block text-help wrap-anywhere text-muted">
              {serviceName(row.provider)} · {row.model}
            </span>
          </td>
          <td>
            <MetricValue status={row.status} value={row.calls} />
          </td>
          <td>
            <MetricValue status={row.status} value={row.failures} />
          </td>
          <td>
            <MetricValue
              status={suppressed ? 'suppressed' : row.status}
              value={row.costEur}
              format={formatEuros}
            />
          </td>
          <td>{formatSeconds(row.p50Ms)}</td>
          <td>{formatSeconds(row.p95Ms)}</td>
        </tr>
      ))}
    </Table>
  );
}
