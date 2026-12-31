import { MetricValue } from '@/components/metric-value';
import { Card } from '@/components/ui/card';
import type { AiAverageCost, AiUsageReport } from '@/lib/api-types';
import { formatEuros, formatNumber } from '@/lib/format-number';

const AVERAGES: Record<
  keyof AiUsageReport['averages'],
  { label: string; counted: string }
> = {
  perEntry: { label: 'Un récit', counted: 'Récits comptés' },
  perStory: { label: 'Une restitution', counted: 'Restitutions comptées' },
  perDigest: { label: 'Un bilan', counted: 'Bilans comptés' },
};

function Average({
  label,
  counted,
  average: { status, count, costEur, excluded },
  suppressed,
}: {
  label: string;
  counted: string;
  average: AiAverageCost;
  suppressed: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt>{label}</dt>
      <dd className="text-modal-title">
        <MetricValue
          status={suppressed ? 'suppressed' : status}
          value={costEur}
          format={formatEuros}
        />
      </dd>
      {count !== null && (
        <dd className="text-muted">
          {counted} : {formatNumber(count)}
        </dd>
      )}
      {!!excluded && (
        <dd className="text-muted">
          Écartés, car leur coût est inconnu : {formatNumber(excluded)}
        </dd>
      )}
    </div>
  );
}

export function AverageCosts({
  report: { averages, suppressed },
}: {
  report: AiUsageReport;
}) {
  return (
    <Card title="Coût moyen">
      <dl className="grid gap-6 text-label sm:grid-cols-3">
        {Object.entries(AVERAGES).map(([key, texts]) => (
          <Average
            key={key}
            {...texts}
            average={averages[key as keyof typeof AVERAGES]}
            suppressed={suppressed}
          />
        ))}
      </dl>
    </Card>
  );
}
