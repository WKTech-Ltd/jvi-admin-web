export interface NextVersion {
  version: string;
  type: string;
  /** Ce qui arrive aux utilisateurs dès la publication. */
  effect: string;
  /** Dans quel cas choisir ce type (docs/politique-version.md du backend). */
  use: string;
}

/**
 * Les deux seules versions que l'API accepte après `current`. Une version ne se
 * retire pas : un numéro saisi à la main pourrait en sauter dix.
 */
export function nextVersions(current: string): NextVersion[] {
  const [major, minor] = current.split('.').map(Number);
  return [
    {
      version: `${major}.${minor + 1}`,
      type: 'Mineure',
      effect: "Informe seulement : l'accord déjà donné reste valable.",
      use: 'Pour une correction ou une reformulation.',
    },
    {
      version: `${major + 1}.0`,
      type: 'Majeure',
      effect:
        "Redemande l'accord de tous. Les analyses s'arrêtent pour chaque personne tant qu'elle n'a pas accepté.",
      use: 'Pour un nouveau prestataire, une nouvelle donnée, un nouvel usage ou une nouvelle durée.',
    },
  ];
}
