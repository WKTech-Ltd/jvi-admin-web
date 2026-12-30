/** « 12 500 », avec l'espace insécable du français. */
export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR');
}
