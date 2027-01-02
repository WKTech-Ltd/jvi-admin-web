import type { AiUsageRow } from '@/lib/api-types';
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

export interface Service {
  provider: string;
  name: string;
  usages: string[];
  calls: number | null;
  unknown: number | null;
  cost: number | null;
  /** De 0 à 1, sur les seuls coûts connus. */
  share: number | null;
}

/** Les appels réunis par service, du plus cher au moins cher. */
export function services(byUsage: AiUsageRow[]): Service[] {
  const spent = knownCost(byUsage);
  return [...Map.groupBy(byUsage, (row) => row.provider)]
    .map(([provider, rows]) => {
      const cost = knownCost(rows);
      return {
        provider,
        name: serviceName(provider),
        usages: [...new Set(rows.map(({ usage }) => USAGES[usage] ?? usage))],
        calls: total(rows, 'calls'),
        unknown: total(rows, 'unknownCostCalls'),
        cost,
        share: cost !== null && spent ? cost / spent : null,
      };
    })
    .sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
}
