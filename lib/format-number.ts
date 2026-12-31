const EUROS = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});
const SMALL_EUROS = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumSignificantDigits: 2,
});
const PERCENT = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const SECONDS = new Intl.NumberFormat('fr-FR', {
  style: 'unit',
  unit: 'second',
  maximumFractionDigits: 2,
});

/** « 12 500 », avec l'espace insécable du français. */
export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR');
}

/** « 42,10 € ». Un très petit coût garde deux chiffres : « 0,0042 € ». */
export function formatEuros(value: number): string {
  return (value > 0 && value < 0.1 ? SMALL_EUROS : EUROS).format(value);
}

/** Une part de 1 : « 64,8 % » pour 0,648. */
export function formatPercent(ratio: number): string {
  return PERCENT.format(ratio);
}

/** Une durée de l'API, en millisecondes : « 2,1 s ». */
export function formatSeconds(milliseconds: number): string {
  return SECONDS.format(milliseconds / 1000);
}
