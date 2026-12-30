const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const MONTH = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
});

/** Une date de l'API, à l'heure de l'appareil : « 30 déc. 2026, 14:05 ». */
export function formatDateTime(date: string): string {
  return DATE_TIME.format(new Date(date));
}

/** Le mois d'une date de l'API, pour un titre : « Décembre 2026 ». */
export function formatMonth(date: string): string {
  const month = MONTH.format(new Date(date));
  return month.charAt(0).toUpperCase() + month.slice(1);
}
