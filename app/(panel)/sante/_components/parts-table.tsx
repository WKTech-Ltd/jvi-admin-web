import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Table } from '@/components/ui/table';
import { formatNumber } from '@/lib/format-number';
import type { PartState, ServicePart } from './service-parts';

const STATES: Record<
  PartState,
  { tone: BadgeTone; label: string; reason?: string }
> = {
  silent: { tone: 'danger', label: 'Ne répond pas' },
  failing: { tone: 'danger', label: "Trop d'échecs" },
  unstable: {
    tone: 'danger',
    label: 'Erreurs répétées',
    reason: 'Plus de 5 en 15 minutes, nouveaux essais compris',
  },
  unknown: {
    tone: 'neutral',
    label: 'Non vérifié',
    reason: 'Impossible sans Redis',
  },
  up: { tone: 'success', label: 'Fonctionne' },
};

function State({ state }: Pick<ServicePart, 'state'>) {
  const { tone, label, reason } = STATES[state];
  return (
    <>
      <Badge tone={tone}>{label}</Badge>
      {reason && <span className="block text-help text-muted">{reason}</span>}
    </>
  );
}

/** L'API lit au plus 100 échecs par file : au-delà, le nombre est inconnu. */
const MAX_FAILED = 100;

const COLUMNS = [
  'Partie du service',
  'État',
  'En attente',
  'En cours',
  'Échecs des 15 dernières minutes',
];

/** Une file muette arrive avec des zéros, qui ne veulent rien dire. */
function counts({ state, queue }: ServicePart): string[] {
  if (!queue) return ['—', '—', '—'];
  if (state === 'silent') return ['Inconnu', 'Inconnu', 'Inconnu'];
  const { waiting, active, failed } = queue;
  return [
    formatNumber(waiting),
    formatNumber(active),
    failed < MAX_FAILED ? formatNumber(failed) : `${MAX_FAILED} ou plus`,
  ];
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
        </tr>
      ))}
    </Table>
  );
}
