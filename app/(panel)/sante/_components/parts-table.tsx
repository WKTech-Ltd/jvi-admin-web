import { Table } from '@/components/ui/table';
import { formatNumber } from '@/lib/format-number';
import { failedText, Severity, State } from './part-state';
import type { ServicePart } from './service-parts';

const COLUMNS = [
  'Partie du service',
  'État',
  'En attente',
  'En cours',
  'Échecs en 15 min',
  'Gravité',
];

/** Une file muette arrive avec des zéros, qui ne veulent rien dire. */
function counts({ state, queue }: ServicePart): string[] {
  if (!queue) return ['—', '—', '—'];
  if (state === 'silent') return ['Inconnu', 'Inconnu', 'Inconnu'];
  const { waiting, active, failed } = queue;
  return [formatNumber(waiting), formatNumber(active), failedText(failed)];
}

export function PartsTable({ parts }: { parts: ServicePart[] }) {
  return (
    <Table
      caption="État de chaque partie du service"
      hideCaption
      columns={COLUMNS}
    >
      {parts.map((part) => (
        <tr key={part.key}>
          <td className="w-3/10">{part.name}</td>
          <td className="w-3/10">
            <State state={part.state} />
          </td>
          {counts(part).map((count, index) => (
            <td key={index}>{count}</td>
          ))}
          <td>
            <Severity state={part.state} />
          </td>
        </tr>
      ))}
    </Table>
  );
}
