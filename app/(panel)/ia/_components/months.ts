const DAY_MS = 24 * 60 * 60 * 1000;
/** `RETENTION_DAYS` du backend, qui efface les mesures plus anciennes. */
const RETENTION_DAYS = 90;

export interface Month {
  /** `AAAA-MM`, le format de l'API. */
  value: string;
  state: 'current' | 'complete' | 'purged';
}

/**
 * Les mois que l'API accepte, du plus récent au plus ancien : ni à venir, ni
 * entièrement effacés. En UTC, comme elle.
 */
export function availableMonths(now = new Date()): Month[] {
  const cutoff = now.getTime() - RETENTION_DAYS * DAY_MS;
  const months: Month[] = [];
  let start: number;
  do {
    const index = now.getUTCMonth() - months.length;
    start = Date.UTC(now.getUTCFullYear(), index, 1);
    months.push({
      value: new Date(start).toISOString().slice(0, 7),
      state: !months.length
        ? 'current'
        : start < cutoff
          ? 'purged'
          : 'complete',
    });
    // Le mois d'avant finit quand celui-ci commence.
  } while (start > cutoff);
  return months;
}
