import { MetricValue } from '@/components/metric-value';
import { HighlightCard } from '@/components/ui/highlight-card';
import type { AiUsageReport } from '@/lib/api-types';
import { formatFcfa, formatNumber } from '@/lib/format-number';

const AVERAGES: {
  key: keyof AiUsageReport['averages'];
  title: string;
  counted: string;
}[] = [
  {
    key: 'perEntry',
    title: "Coût moyen d'un récit",
    counted: 'Récits comptés',
  },
  {
    key: 'perStory',
    title: "Coût moyen d'une restitution",
    counted: 'Restitutions comptées',
  },
  {
    key: 'perDigest',
    title: "Coût moyen d'un bilan",
    counted: 'Bilans comptés',
  },
];

/** Une carte par coût moyen, à ranger dans la grille de l'écran. */
export function AverageCosts({
  report: { averages, suppressed },
}: {
  report: AiUsageReport;
}) {
  return AVERAGES.map(({ key, title, counted }) => {
    const { status, count, costEur, excluded } = averages[key];
    return (
      <HighlightCard key={key} title={title}>
        <p className="text-quote">
          <MetricValue
            status={suppressed ? 'suppressed' : status}
            value={costEur}
            format={formatFcfa}
          />
        </p>
        {count !== null && (
          <p>
            {counted} : {formatNumber(count)}
          </p>
        )}
        {!!excluded && (
          <p>Écartés, car leur coût est inconnu : {formatNumber(excluded)}</p>
        )}
      </HighlightCard>
    );
  });
}
