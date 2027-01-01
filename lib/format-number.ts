/** Taux fixe et officiel : un euro vaut toujours 655,957 francs CFA. */
export const FCFA_PER_EURO = 655.957;
const FCFA = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const SMALL_FCFA = new Intl.NumberFormat('fr-FR', {
  maximumSignificantDigits: 2,
});

const PERCENT = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const CHANGE = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 0,
  signDisplay: 'exceptZero',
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

/**
 * Un montant de l'API, en euros, converti : « 26 238 FCFA ». Un petit coût garde
 * deux chiffres, « 2,8 FCFA » : arrondi, il pourrait passer pour nul.
 */
export function formatFcfa(euros: number): string {
  const amount = euros * FCFA_PER_EURO;
  return `${(amount < 100 ? SMALL_FCFA : FCFA).format(amount)}\u00a0FCFA`;
}

/** Une part de 1 : « 64,8 % » pour 0,648. */
export function formatPercent(ratio: number): string {
  return PERCENT.format(ratio);
}

/** Un écart, avec son signe : « +20 % » pour 0,2. */
export function formatChange(ratio: number): string {
  return CHANGE.format(ratio);
}

/** Une durée de l'API, en millisecondes : « 2,1 s ». */
export function formatSeconds(milliseconds: number): string {
  return SECONDS.format(milliseconds / 1000);
}
