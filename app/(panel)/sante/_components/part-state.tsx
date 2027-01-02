import { Badge, type BadgeTone } from '@/components/ui/badge';
import { formatNumber } from '@/lib/format-number';
import type { PartState, ServicePart } from './service-parts';

const HIGH = { label: 'Élevée', className: 'bg-danger text-white' };
/** Texte noir : blanc, il n'aurait que 2,3:1 de contraste sur ce jaune. */
const MEDIUM = {
  label: 'Moyenne',
  className: 'bg-severity-medium text-black',
};

const STATES: Record<
  PartState,
  {
    tone: BadgeTone;
    label: string;
    reason?: string;
    severity?: typeof HIGH;
  }
> = {
  silent: { tone: 'danger', label: 'Ne répond pas', severity: HIGH },
  failing: { tone: 'danger', label: "Trop d'échecs", severity: HIGH },
  unstable: {
    tone: 'danger',
    label: 'Erreurs répétées',
    reason: 'Plus de 5 en 15 minutes, nouveaux essais compris',
    severity: MEDIUM,
  },
  unknown: {
    tone: 'neutral',
    label: 'Non vérifié',
    reason: 'Impossible sans Redis',
  },
  up: { tone: 'success', label: 'Fonctionne' },
};

type Props = Pick<ServicePart, 'state'>;

export function State({ state }: Props) {
  const { tone, label, reason } = STATES[state];
  return (
    <>
      <Badge tone={tone}>{label}</Badge>
      {reason && <span className="block text-help text-muted">{reason}</span>}
    </>
  );
}

export function Severity({ state }: Props) {
  const { severity } = STATES[state];
  if (!severity) return '—';
  return (
    <span
      className={`inline-flex h-7.5 w-26 items-center justify-center rounded-full text-help font-semibold ${severity.className}`}
    >
      {severity.label}
    </span>
  );
}

/** L'API lit au plus 100 échecs par file : au-delà, le nombre est inconnu. */
const MAX_FAILED = 100;

export function failedText(failed: number): string {
  return failed < MAX_FAILED ? formatNumber(failed) : `${MAX_FAILED} ou plus`;
}
