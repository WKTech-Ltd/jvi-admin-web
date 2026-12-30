const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Une date de l'API, à l'heure de l'appareil : « 30 déc. 2026, 14:05 ». */
export function formatDateTime(date: string): string {
  return DATE_TIME.format(new Date(date));
}
