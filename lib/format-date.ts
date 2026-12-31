const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const MONTH = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
});
// Un jour de l'API est en UTC : converti, il deviendrait la veille en Amérique.
const DAYS = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
const SHORT_DAY = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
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

/** Du premier au dernier jour (`AAAA-MM-JJ`) : « 14–20 déc. 2026 ». */
export function formatDays(first: string, last: string): string {
  return DAYS.formatRange(new Date(first), new Date(last));
}

/** Un jour (`AAAA-MM-JJ`), sans l'année : « 14 déc. ». */
export function formatShortDay(day: string): string {
  return SHORT_DAY.format(new Date(day));
}
