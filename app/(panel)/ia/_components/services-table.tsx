import { MetricValue } from '@/components/metric-value';
import { Table } from '@/components/ui/table';
import { formatFcfa, formatNumber, formatPercent } from '@/lib/format-number';
import type { Service } from './services';

export function ServicesTable({
  services,
  suppressed,
}: {
  services: Service[];
  suppressed: boolean;
}) {
  return (
    <Table
      caption="Détail par service"
      columns={['Service', 'Appels', 'Coût connu', 'Part du coût connu']}
    >
      {services.map(
        ({ provider, name, usages, calls, unknown, cost, share }) => (
          <tr key={provider}>
            <td className="w-2/5">
              {name}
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
                format={formatFcfa}
              />
              {!!unknown && (
                <span className="block text-help text-muted">
                  Appels au coût inconnu : {formatNumber(unknown)}
                </span>
              )}
            </td>
            <td className="w-1/5">
              {share === null ? '—' : formatPercent(share)}
            </td>
          </tr>
        ),
      )}
    </Table>
  );
}
