import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Table } from '@/components/ui/table';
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

export function PartsTable({ parts }: { parts: ServicePart[] }) {
  return (
    <Table
      caption="État de chaque partie du service"
      hideCaption
      columns={['Partie du service', 'État']}
    >
      {parts.map(({ key, name, state }) => (
        <tr key={key}>
          <td className="w-1/2">{name}</td>
          <td className="w-1/2">
            <State state={state} />
          </td>
        </tr>
      ))}
    </Table>
  );
}
